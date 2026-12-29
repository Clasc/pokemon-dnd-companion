import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import type { AuthAdapter, AuthUser } from "@/lib/auth/types";
import { getFirebaseAuth } from "./client";

function toAuthUser(user: User | null): AuthUser | null {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
  };
}

const REDIRECT_FALLBACK_CODES = new Set([
  "auth/popup-blocked",
  "auth/cancelled-popup-request",
  "auth/operation-not-supported-in-this-environment",
]);

export function createFirebaseAuthAdapter(): AuthAdapter {
  return {
    onAuthChange(callback, onError) {
      return onAuthStateChanged(
        getFirebaseAuth(),
        (user) => callback(toAuthUser(user)),
        (err) => onError?.(err),
      );
    },

    async signInWithGoogle() {
      const auth = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      try {
        await signInWithPopup(auth, provider);
      } catch (err) {
        const code = (err as { code?: string } | null)?.code ?? "";
        if (REDIRECT_FALLBACK_CODES.has(code)) {
          await signInWithRedirect(auth, provider);
          return;
        }
        throw err;
      }
    },

    async signOut() {
      await firebaseSignOut(getFirebaseAuth());
    },
  };
}
