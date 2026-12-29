"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { SaveData } from "@/types/save";
import type { AuthAdapter, AuthUser } from "@/lib/auth/types";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { clearUserLocalData } from "@/lib/cloud/localMirror";
import { CloudSyncController } from "@/lib/cloud/syncController";
import type { CloudSaveGateway, CloudSyncStatus } from "@/lib/cloud/types";
import { useAppStore } from "@/store";

type AuthStatus = "loading" | "signed-out" | "signed-in" | "unconfigured";

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  signInError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  syncStatus: CloudSyncStatus;
  pendingImport: SaveData | null;
  resolveImportChoice: (choice: "import" | "fresh") => void;
  retrySync: () => void;
  externalUpdateCount: number;
}

const TEST_USER: AuthUser = {
  uid: "jest-test-user",
  email: "player@example.test",
  displayName: "Test Player",
  photoURL: null,
};

const noop = () => {};
const noopAsync = async () => {};

/**
 * Default inert signed-in context: lets bare component tests (e.g. <TopBar /> without
 * <AuthProvider>) and all pre-existing store/screen tests run without Firebase or mocks.
 */
const DEFAULT_TEST_CONTEXT: AuthContextValue = {
  status: "signed-in",
  user: TEST_USER,
  signInError: null,
  signIn: noopAsync,
  signOut: noopAsync,
  syncStatus: "synced",
  pendingImport: null,
  resolveImportChoice: noop,
  retrySync: noop,
  externalUpdateCount: 0,
};

const AuthContext = createContext<AuthContextValue>(DEFAULT_TEST_CONTEXT);

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string } | null)?.code ?? "";
  switch (code) {
    case "auth/popup-closed-by-user":
      return "Google sign-in was closed before finishing. Please try again.";
    case "auth/unauthorized-domain":
      return "This domain isn't authorized in Firebase yet. Add your Vercel or local domain under Authentication → Settings → Authorized domains.";
    case "auth/network-request-failed":
      return "Network error during Google sign-in. Check your connection and try again.";
    case "auth/operation-not-allowed":
      return "Google sign-in isn't enabled in Firebase yet. Enable the Google provider in Firebase Authentication.";
    case "auth/configuration-not-found":
      return "Google sign-in isn't set up in Firebase yet. In Firebase Console open Build → Authentication → Get started, then enable the Google provider and click Save.";
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid":
      return "Firebase API key is invalid or restricted. Check NEXT_PUBLIC_FIREBASE_API_KEY.";
    case "auth/app-not-authorized":
      return "This Firebase app isn't authorized for this domain or API key. Check Firebase web app config and Authorized domains.";
    case "auth/internal-error":
      return "Firebase Authentication is unreachable or not enabled yet. Confirm Authentication is enabled in Firebase Console and try again.";
    default:
      return "Google sign-in couldn't be completed. Please try again.";
  }
}

interface AuthProviderProps {
  children: ReactNode;
  /** Optional DI seams for tests with fake adapters/gateways (never used in production). */
  authAdapter?: AuthAdapter;
  gateway?: CloudSaveGateway;
}

export function AuthProvider({ children, authAdapter, gateway }: AuthProviderProps) {
  const isTestEnv = process.env.NODE_ENV === "test" && !authAdapter;

  // Firebase SDK is dynamically imported ONLY in the browser when auth runs — keeps Jest's
  // jsdom environment (which resolves firebase/* to Node CJS builds needing Node `fetch`) clean.
  const [deps, setDeps] = useState<{ adapter: AuthAdapter; gateway: CloudSaveGateway } | null>(() =>
    authAdapter && gateway ? { adapter: authAdapter, gateway } : null,
  );

  const adapter = isTestEnv ? null : (deps?.adapter ?? null);
  const cloudGateway = isTestEnv ? null : (deps?.gateway ?? null);

  const [status, setStatus] = useState<AuthStatus>(() => (isTestEnv ? "signed-in" : "loading"));
  const [user, setUser] = useState<AuthUser | null>(isTestEnv ? TEST_USER : null);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<{
    status: CloudSyncStatus;
    pendingImport: AuthContextValue["pendingImport"];
    externalUpdateCount: number;
  }>({
    status: isTestEnv ? "synced" : "loading",
    pendingImport: null,
    externalUpdateCount: 0,
  });

  const controllerRef = useRef<CloudSyncController | null>(null);

  // Lazily load Firebase adapters once in browser environments (or use injected test deps).
  useEffect(() => {
    if (isTestEnv || deps) return;
    if (authAdapter && gateway) {
      setDeps({ adapter: authAdapter, gateway });
      return;
    }
    if (!isFirebaseConfigured()) {
      setStatus("unconfigured");
      return;
    }

    let cancelled = false;
    Promise.all([import("@/lib/firebase/authAdapter"), import("@/lib/cloud/firestoreGateway")])
      .then(([{ createFirebaseAuthAdapter }, { createFirestoreGateway }]) => {
        if (cancelled) return;
        setDeps({ adapter: createFirebaseAuthAdapter(), gateway: createFirestoreGateway() });
      })
      .catch(() => {
        if (!cancelled) setStatus("unconfigured");
      });

    return () => {
      cancelled = true;
    };
  }, [isTestEnv, deps, authAdapter, gateway]);

  // Subscribe to Firebase Auth state once adapters are ready.
  useEffect(() => {
    if (isTestEnv || !adapter) return;
    const unsubscribe = adapter.onAuthChange(
      (nextUser) => {
        setSignInError(null);
        setUser(nextUser);
        setStatus(nextUser ? "signed-in" : "signed-out");
      },
      (err) => {
        setUser(null);
        setSignInError(friendlyAuthError(err));
        setStatus("signed-out");
      },
    );
    return () => unsubscribe();
  }, [adapter, isTestEnv]);

  // Run one CloudSyncController per signed-in user ID.
  useEffect(() => {
    if (isTestEnv || !user || !cloudGateway) return;
    let active = true;
    const controller = new CloudSyncController({ userId: user.uid, gateway: cloudGateway });
    controllerRef.current = controller;

    setSyncState({ status: "loading", pendingImport: null, externalUpdateCount: 0 });
    const unsubscribe = controller.subscribe(() => {
      if (active) setSyncState(controller.getSnapshot());
    });

    void controller.start().then(() => {
      if (active) setSyncState(controller.getSnapshot());
    });

    return () => {
      active = false;
      unsubscribe();
      controller.dispose();
      if (controllerRef.current === controller) controllerRef.current = null;
    };
  }, [user, cloudGateway, isTestEnv]);

  const signIn = useCallback(async () => {
    if (!adapter) return;
    setSignInError(null);
    try {
      await adapter.signInWithGoogle();
    } catch (err) {
      setSignInError(friendlyAuthError(err));
    }
  }, [adapter]);

  const signOut = useCallback(async () => {
    if (isTestEnv) return;
    controllerRef.current?.dispose();
    controllerRef.current = null;

    if (user?.uid) clearUserLocalData(user.uid);
    useAppStore.getState().resetAll();
    try {
      window.localStorage.removeItem("app-store");
    } catch {
      // ignore
    }
    setUser(null);
    setStatus("signed-out");
    setSyncState({ status: "loading", pendingImport: null, externalUpdateCount: 0 });
    setSignInError(null);

    try {
      await adapter?.signOut();
    } catch {
      setSignInError("Signed out locally, but cloud session could not be confirmed. Please refresh.");
    }
  }, [adapter, isTestEnv, user]);

  const resolveImportChoice = useCallback((choice: "import" | "fresh") => {
    controllerRef.current?.resolveImportChoice(choice);
  }, []);

  const retrySync = useCallback(() => {
    controllerRef.current?.retrySync();
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    if (isTestEnv) return DEFAULT_TEST_CONTEXT;
    return {
      status,
      user,
      signInError,
      signIn,
      signOut,
      syncStatus: status === "signed-in" ? syncState.status : "loading",
      pendingImport: syncState.pendingImport,
      resolveImportChoice,
      retrySync,
      externalUpdateCount: syncState.externalUpdateCount,
    };
  }, [
    isTestEnv,
    status,
    user,
    signInError,
    signIn,
    signOut,
    syncState,
    resolveImportChoice,
    retrySync,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
