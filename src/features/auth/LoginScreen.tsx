"use client";

import { useState } from "react";
import { useAuth } from "./AuthContext";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

export function LoginScreen() {
  const { signIn, signInError } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signIn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent-hover">
            <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h6m6 0h6" />
              <circle cx="12" cy="12" r="2.6" fill="var(--color-surface)" />
            </svg>
          </span>
          <span className="font-display text-lg font-semibold text-ink">Field Guide</span>
        </div>

        <h1 className="font-display mt-6 text-2xl font-semibold leading-tight text-ink sm:text-3xl">
          Your party, saved to your Google account.
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
          Sign in with Google to keep your trainer, Pokémon, moves, and bag backed up privately in the cloud — and
          continue on any phone, tablet, or laptop.
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={handleClick}
          className="mt-7 inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface text-sm font-semibold text-ink shadow-sm transition-colors duration-150 select-none hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-line-strong border-t-accent" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              <GoogleMark />
              Continue with Google
            </>
          )}
        </button>

        {signInError ? (
          <p role="alert" className="mt-4 rounded-xl bg-accent-soft px-3.5 py-2.5 text-xs font-medium leading-relaxed text-accent-hover">
            {signInError}
          </p>
        ) : null}

        <p className="mt-6 text-center text-xs leading-relaxed text-ink-subtle">
          Each Google account can only access its own save. Offline taps are mirrored locally while you&apos;re signed in
          and cleared when you sign out.
        </p>
      </div>
    </div>
  );
}
