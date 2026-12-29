---
title: Google Login & Cloud Saves (Firebase Auth + Firestore)
version: 1.0
date_created: 2026-12-29
owner: Pokemon DnD Companion
status: in_progress
started: 2026-12-29
tags: [feature, auth, firebase, cloud-sync, security]
---

# Google Login & Cloud Saves (Firebase Auth + Firestore)

## Problem Statement

The app is hosted on Vercel and stores saves only in per-browser `localStorage`. Users want each player's save stored privately **behind their Google login** in the cloud, syncing across devices — replacing the project's original "local-only, no accounts/backend" rule (explicitly approved by user on 2026-12-29). Additionally, before putting auth on public Vercel, `next@15.4.10` carries critical production advisories.

## User-Confirmed Decisions (2026-12-29)

1. **Stack:** **Firebase Authentication (Google provider)** + **Cloud Firestore** (`firebase@13.5.1`). No `next-auth` (v4 incompatible with Next 15 App Router conventions; v5 is still beta on npm). Client SDK + Firestore Security Rules — no custom backend server or OAuth client secret in env vars.
2. **Storage model:** **Cloud source of truth + local offline mirror.** Per-user local mirror stored under `cloud-mirror:{uid}` (and active session under existing Zustand `app-store` key). Mirror is **isolated per Google account** and **cleared on logout**. This keeps HP/PP taps instant during table Wi-Fi drops and keeps existing store/tests working.
3. **Login requirement:** **Google login required** to use the app. Unauthenticated visitors see a clean Field Guide Google sign-in screen (no access to Session/Reference/Rules until signed in).
4. **Save slots & existing saves:** **1 save per Google account** (`saves/{uid}` Firestore document). On sign-in when cloud has **no** save yet and the browser has a non-empty legacy `localStorage["app-store"]` save, show a confirm **`Sheet`** offering **"Import local save"** vs **"Start fresh"** — never silently overwrite cloud data or an existing cloud save. Never prompt repeatedly once answered for that user on that browser.

## Security Prerequisite: Next.js Bump

- Bump `next` and `eslint-config-next` exact pin `15.4.10` → `15.5.31` (compatible with pinned `react@19.1.0`/`react-dom@19.1.0` and existing tests).
- Update `bugs/bug-004-npm-vulnerabilities.md` with measured post-bump audit counts (critical production advisories cleared; remaining Next-16-only nested `postcss` advisories documented; do **not** jump to Next 16).
- Update `AGENTS.md` (routes/overview & §9 guardrails) and `README.md` to document the new Google-auth + Firestore cloud model (replacing "local browser persistence only — no backend, accounts" guardrail with the approved exception; still no DM mode/multiplayer table sync, no server database credentials, no custom backend).

## Data Model & Security Rules

Firestore document at `saves/{userId}` (document ID = Firebase Auth `uid`):
```ts
{
  userId: string;        // === auth.uid (validated by rules)
  data: SaveData;        // normalized via normalizeSaveData before write & after read
  schemaVersion: number; // SAVE_SCHEMA_VERSION (2)
  revision: number;      // monotonic integer per controller write
  clientId: string;      // random per controller instance (createId()) for echo protection
  updatedAt: string;     // ISO timestamp
}
```

`firestore.rules` (in repo root; also add `firebase.json` pointing `firestore.rules` so `npx firebase-tools deploy --only firestore:rules` works if desired):
- `match /saves/{userId}`:
  - `allow read, delete`: `request.auth != null && request.auth.uid == userId`
  - `allow create, update`: owner UID match AND `request.resource.data.userId == userId` AND `request.resource.data.schemaVersion == 2` AND `request.resource.data.data is map`
- `match /{document=**}` default `allow read, write: if false;` (PokeAPI cache stays only in localStorage, never written to Firestore).

## Architecture

### Modules
- `src/lib/auth/types.ts` — `AuthUser` and `AuthAdapter` (`onAuthChange`, `signInWithGoogle`, `signOut`).
- `src/lib/firebase/config.ts` — reads public `NEXT_PUBLIC_FIREBASE_*` env vars, `isFirebaseConfigured` check.
- `src/lib/firebase/client.ts` — lazy Firebase app singleton, `getFirebaseAuth()`, `getFirestoreDb()` using `initializeFirestore(app, { localCache: memoryLocalCache() })` so Firestore never persists user data into shared browser IndexedDB across accounts/logouts.
- `src/lib/firebase/authAdapter.ts` — `createFirebaseAuthAdapter()` using `onAuthStateChanged`, `GoogleAuthProvider`, `signInWithPopup` (falls back to `signInWithRedirect` on `auth/popup-blocked` / `auth/cancelled-popup-request` / `auth/operation-not-supported-in-this-environment`), `signOut`. Also strips custom `authDomain` default if env supplies `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`.
- `src/lib/cloud/types.ts` — `CloudSaveDocument`, `CloudSaveGateway` (`fetchSave`, `writeSave`, `subscribeSave`), `CloudSyncStatus` (`"loading" | "syncing" | "synced" | "offline" | "error"`).
- `src/lib/cloud/firestoreGateway.ts` — production `CloudSaveGateway` over `firebase/firestore` (`getDoc`, `setDoc` merge, `onSnapshot`); validates shapes and runs `normalizeSaveData` on read/write.
- `src/lib/cloud/localMirror.ts` — per-user local mirror & legacy-save helpers:
  - Mirror key `cloud-mirror:{uid}`; mirror current `app-store` string into user mirror after state changes/cloud loads.
  - `readLegacySaveData()` reads and normalizes current `localStorage["app-store"]` (`parsed.state` envelope or raw) and returns `null` when absent/invalid/empty (`!trainer && 0 Pokémon`).
  - `clearUserLocalData(uid)` removes `cloud-mirror:{uid}` and `app-store` on explicit logout.
  - Per-browser `cloud-import-prompted:{uid}` flag so the first-login offer appears at most once per account per browser.

### `CloudSyncController` (`src/lib/cloud/syncController.ts`)
Framework-independent class using the **real `useAppStore`** (never mocked) and an injected `CloudSaveGateway` (Firestore in prod, in-memory fake in Jest tests). Exposes `subscribe(listener)` + `getSnapshot()` for `useSyncExternalStore` and `start()`/`dispose()`/`resolveImportChoice(choice)`/`retrySync()`.

- **`start()`:**
  1. Capture `legacy = readLegacySaveData()` **before** touching store or `app-store`.
  2. `gateway.fetchSave(uid)`:
     - **Found cloud doc:** apply `importSaveData(cloud.data)` to store, mirror locally, record `lastKnownJson`, mirror status `synced`/`offline`, attach store subscription + `onSnapshot`.
     - **No cloud doc & legacy non-empty save & not prompted:** set `pendingImport = legacy` in snapshot (AuthGate shows `ImportLocalSaveSheet`), status `synced`, hold store subscriptions until choice resolves.
     - **No cloud doc & (no legacy or already prompted):** `resetAll()` to clean state (never leak another account's local store), mirror, best-effort initial `writeSave`, attach listeners.
  - If `fetchSave` **rejects** (offline on initial load): try per-user mirror `cloud-mirror:{uid}` via `loadUserMirrorToStore` (applies via store `importSaveData` with normalized parsed `state`), set status `offline` (or `pendingImport` if no mirror and legacy non-empty & unprompted), still attach listeners so reconnect syncs.

- **Outgoing writes:** `useAppStore.subscribe` watching references of `trainer`, `pokemonTeam`, `activePokemonId` → immediately mirror to `cloud-mirror:{uid}` → debounce `600ms` → `flushPush()` normalizes via `normalizeSaveData` and compares `JSON.stringify` against `lastKnownJson` (skips no-op / echo). On push: bump `revision`, set `lastKnownJson` optimistically, status `syncing`/`offline`, fire `gateway.writeSave(...)` **without blocking UI** (Firestore `setDoc` promises can hang offline until reconnect) and on resolve set `status = synced` if still latest and online; on reject set `status = error` (local mirror intact) unless offline.

- **Incoming snapshots / reconnect:**
  - Ignore `null` docs (never wipe local data on missing remote doc after init).
  - Compute `incomingJson` from normalized `cloudDoc.data`. If `incomingJson === lastKnownJson` → echo or already applied; refresh `status` (`synced`/`offline`) and return.
  - If local store has unpushed edits (`currentLocalJson !== lastKnownJson`) → local pending edits win: immediately `flushPush()` instead of overwriting user's live taps.
  - Otherwise apply external change via store `importSaveData`, update `lastKnownJson` and `revision`, mirror to `cloud-mirror:{uid}`, status `synced` (triggers optional one-time toast `"Synced changes from another device"`).

- **`online` / `offline` events:** offline → status `offline`; online → reconcile by `gateway.fetchSave(uid)` through same incoming-apply logic (or flush local push if local dirty).

### UI & Layout
- `src/features/auth/AuthContext.tsx` — `AuthProvider` with injectable `authAdapter` & `gateway` props (default Firebase implementations when `isFirebaseConfigured`, skipped in `NODE_ENV === "test"` default context).
  - Default context value (for bare component tests like `TopBar.test.tsx` rendering without `AuthProvider`) = signed-in test user `uid: "jest-test-user"`, `syncStatus: "synced"`, `pendingImport: null` — so **all existing Jest tests pass with zero store mocks and zero Firebase initialization in tests**.
  - In production (`NODE_ENV !== "test"`), real listener drives `status`. Dynamic-import or lazy-load Firebase adapter modules so Jest never executes Firebase client code by default.
  - Explicit `signOut()`: dispose sync controller, `clearUserLocalData(uid)`, `useAppStore.getState().resetAll()`, clear `app-store` in localStorage, then `authAdapter.signOut()` — guarantees next user on same browser never sees previous user's data.
- `src/features/auth/AuthGate.tsx` — wraps `TopBar` + `main` inside `layout.tsx` within `ToastProvider` + `AuthProvider`:
  - Signed-in & sync initial load complete → renders `ImportLocalSaveSheet` (if `pendingImport`) + `{children}`.
  - Loading auth session → calm Field Guide splash spinner card (no timed delay; immediate as soon as Firebase reports auth state).
  - Signed out → `LoginScreen` (Field Guide card, official-style Google "G" SVG mark, `Continue with Google` button, loading state on button only while popup in flight, inline `role="alert"` on `signInError`, no `window.alert`). Explains saves sync privately to their Google account.
  - `unconfigured` (env vars missing outside test) → clear developer setup card naming required `NEXT_PUBLIC_FIREBASE_*` variables and pointing to `README.md` — **never silently falls back to unauthenticated localStorage**.
- `src/components/layout/AccountMenu.tsx` — in `TopBar` next to `SaveMenu` (only rendered when user present):
  - Monogram/avatar button (`aria-label` `"Account and sync options"`, `aria-haspopup="menu"`, `aria-expanded`) opening `role="menu"` popover (ArrowUp/Down, Escape closes and restores focus to trigger, outside pointerdown closes — same accessibility pattern as `SaveMenu`).
  - Shows user name/email, live sync status line (`Saved to cloud`, `Syncing…`, `Offline — saved on this device`, `Sync error — changes saved locally`), **`Retry sync`** item when `error`/`offline`, and **`Sign out`** menuitem.
- `src/features/auth/ImportLocalSaveSheet.tsx` — `<Sheet>` confirm with incoming local save summary (trainer name · level, Pokémon count) vs empty cloud account, `Start fresh` (secondary) and `Import local save` (primary) actions.

### Env & Config Files
- `.gitignore` currently ignores `.env*` → add `!.env.local.example` exception and commit `.env.local.example` with documented `NEXT_PUBLIC_FIREBASE_*` keys (public web config, never secret keys).
- `README.md`: add **Vercel + Google Login Setup** section (Firebase Console steps, Firestore rules deploy via `npx firebase-tools deploy --only firestore:rules` or paste in Console, Authorized Domains `localhost` + Vercel domain, Vercel env vars, redeploy, local `.env.local`).

## Acceptance Criteria

- [x] Next `15.5.31` installed exact, `eslint-config-next@15.5.31` exact, all existing tests/build pass on bumped Next.
- [x] `firestore.rules` restricts `saves/{userId}` strictly to `request.auth.uid == userId`, validates shape, default-denies everything else.
- [x] AuthGate requires Google sign-in outside tests; missing env config never silently uses local-only mode; login error surfaces inline with `role="alert"`.
- [x] Cloud load uses Firestore data as source; first-login local import prompt appears only for non-empty legacy local save when cloud doc absent; choosing import pushes to cloud, choosing fresh resets cleanly without clobbering pre-existing cloud saves.
- [x] Per-user mirror `cloud-mirror:{uid}` works offline and is cleared on logout together with active `app-store` and Zustand state — Account B on same browser never sees Account A's data.
- [x] Debounced push, self-echo suppression (`clientId`/`lastKnownJson`), external device change application, pending-local protection, offline/reconnect handling, and Undo-less sync status all implemented via controller using real store.
- [ ] Live end-to-end Google sign-in against the user's real Firebase project (requires user to create Firebase project & supply public web config) verified on `localhost` / Vercel preview before merging to `main`.
