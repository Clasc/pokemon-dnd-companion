export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface AuthAdapter {
  onAuthChange(callback: (user: AuthUser | null) => void, onError?: (error: unknown) => void): () => void;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
}
