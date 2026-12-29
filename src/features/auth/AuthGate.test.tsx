import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider } from "./AuthContext";
import { AuthGate } from "./AuthGate";
import { TopBar } from "@/components/layout/TopBar";
import { ToastProvider } from "@/components/shared/Toast";
import { useAppStore } from "@/store";
import type { AuthAdapter, AuthUser } from "@/lib/auth/types";
import type { CloudSaveDocument, CloudSaveGateway } from "@/lib/cloud/types";
import { SAVE_SCHEMA_VERSION, normalizeSaveData } from "@/store/migrate";
import { makeTrainer } from "@/fixtures";

jest.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

class FakeAuthAdapter implements AuthAdapter {
  user: AuthUser | null = null;
  listeners = new Set<(u: AuthUser | null) => void>();
  signInWithGoogle = jest.fn(async () => {});
  signOut = jest.fn(async () => {
    this.emit(null);
  });

  onError?: (e: unknown) => void;

  onAuthChange(cb: (u: AuthUser | null) => void, onError?: (e: unknown) => void): () => void {
    this.onError = onError;
    this.listeners.add(cb);
    cb(this.user);
    return () => {
      this.listeners.delete(cb);
      this.onError = undefined;
    };
  }

  emit(u: AuthUser | null) {
    this.user = u;
    for (const cb of this.listeners) cb(u);
  }
}

class FakeGateway implements CloudSaveGateway {
  docs = new Map<string, CloudSaveDocument>();
  private listeners = new Map<string, Set<(d: CloudSaveDocument | null) => void>>();

  async fetchSave(uid: string) {
    return this.docs.get(uid) ?? null;
  }

  async writeSave(doc: CloudSaveDocument) {
    this.docs.set(doc.userId, { ...doc, data: normalizeSaveData(doc.data) });
    for (const l of this.listeners.get(doc.userId) ?? []) l(this.docs.get(doc.userId)!);
  }

  subscribeSave(uid: string, onDoc: (d: CloudSaveDocument | null) => void) {
    if (!this.listeners.has(uid)) this.listeners.set(uid, new Set());
    this.listeners.get(uid)!.add(onDoc);
    return () => {
      this.listeners.get(uid)?.delete(onDoc);
    };
  }
}

function renderFlow(adapter: FakeAuthAdapter, gateway: FakeGateway) {
  return render(
    <ToastProvider>
      <AuthProvider authAdapter={adapter} gateway={gateway}>
        <AuthGate>
          <TopBar />
          <div>Protected Session Content</div>
        </AuthGate>
      </AuthProvider>
    </ToastProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  useAppStore.getState().resetAll();
});

afterEach(() => {
  window.localStorage.clear();
});

describe("AuthGate & AuthProvider flow", () => {
  it("gates protected UI behind Google login, then loads and renders app for signed-in user", async () => {
    const adapter = new FakeAuthAdapter();
    const gateway = new FakeGateway();
    renderFlow(adapter, gateway);

    expect(await screen.findByText("Your party, saved to your Google account.")).toBeInTheDocument();
    expect(screen.queryByText("Protected Session Content")).toBeNull();

    await userEvent.setup().click(screen.getByRole("button", { name: /Continue with Google/ }));
    expect(adapter.signInWithGoogle).toHaveBeenCalledTimes(1);

    const user: AuthUser = { uid: "alice", email: "alice@example.com", displayName: "Alice", photoURL: null };
    adapter.emit(user);

    expect(await screen.findByText("Protected Session Content")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Account and sync options" })).toBeInTheDocument();
  });

  it("shows inline error alert on failed Google sign-in", async () => {
    const adapter = new FakeAuthAdapter();
    adapter.signInWithGoogle.mockRejectedValueOnce({ code: "auth/unauthorized-domain" });
    const gateway = new FakeGateway();
    renderFlow(adapter, gateway);

    await screen.findByText("Your party, saved to your Google account.");
    await userEvent.setup().click(screen.getByRole("button", { name: /Continue with Google/ }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("domain isn't authorized");
    expect(screen.queryByText("Protected Session Content")).toBeNull();
  });

  it("surfaces initial Firebase Auth errors on the login screen instead of hanging on loading", async () => {
    const adapter = new FakeAuthAdapter();
    renderFlow(adapter, new FakeGateway());

    adapter.onError?.({ code: "auth/invalid-api-key" });

    const alert = await screen.findByText(/Firebase API key is invalid/, { selector: "p[role='alert']" });
    expect(alert).toBeInTheDocument();
    expect(screen.queryByText("Protected Session Content")).toBeNull();

    adapter.onError?.({ code: "auth/configuration-not-found" });
    expect(await screen.findByText(/Get started/, { selector: "p[role='alert']" })).toBeInTheDocument();
  });

  it("clears local mirror and store on sign out so the next account never sees previous user's data", async () => {
    const adapter = new FakeAuthAdapter();
    const gateway = new FakeGateway();
    gateway.docs.set("alice", {
      userId: "alice",
      data: normalizeSaveData({ trainer: makeTrainer({ name: "AliceSecret" }), pokemonTeam: {} }),
      schemaVersion: SAVE_SCHEMA_VERSION,
      revision: 1,
      clientId: "seed",
      updatedAt: new Date().toISOString(),
    });

    renderFlow(adapter, gateway);
    await screen.findByText("Your party, saved to your Google account.");
    adapter.emit({ uid: "alice", email: "alice@example.com", displayName: "Alice", photoURL: null });
    await screen.findByText("Protected Session Content");
    expect(useAppStore.getState().trainer?.name).toBe("AliceSecret");

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Account and sync options" }));
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Sign out" }));

    await screen.findByText("Your party, saved to your Google account.");
    expect(window.localStorage.getItem("cloud-mirror:alice")).toBeNull();
    expect(window.localStorage.getItem("app-store")).toBeNull();
    expect(useAppStore.getState().trainer).toBeNull();

    // Bob signs in on same browser -> sees his own fresh save, not Alice's
    adapter.emit({ uid: "bob", email: "bob@example.com", displayName: "Bob", photoURL: null });
    await screen.findByText("Protected Session Content");
    await waitFor(() => expect(useAppStore.getState().trainer).toBeNull());
  });
});
