import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { initializeFirestore, memoryLocalCache, type Firestore } from "firebase/firestore";
import { getFirebaseConfig } from "./config";

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let firestoreInstance: Firestore | null = null;

function getOrInitApp(): FirebaseApp {
  if (appInstance) return appInstance;
  const config = getFirebaseConfig();
  if (!config) throw new Error("Firebase is not configured (missing NEXT_PUBLIC_FIREBASE_* env vars).");
  appInstance = getApps()[0] ?? initializeApp(config);
  return appInstance;
}

export function getFirebaseAuth(): Auth {
  if (!authInstance) {
    authInstance = getAuth(getOrInitApp());
  }
  return authInstance;
}

/**
 * Firestore with an IN-MEMORY cache only — prevents Firestore from storing user saves in
 * shared browser IndexedDB across Google accounts. Our per-user offline mirror is managed
 * explicitly in `src/lib/cloud/localMirror.ts` (localStorage, cleared on logout).
 */
export function getFirestoreDb(): Firestore {
  if (!firestoreInstance) {
    firestoreInstance = initializeFirestore(getOrInitApp(), { localCache: memoryLocalCache() });
  }
  return firestoreInstance;
}
