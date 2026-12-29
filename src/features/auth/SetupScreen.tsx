export function SetupScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
        <p className="text-xs font-semibold tracking-wider text-accent uppercase">Cloud setup required</p>
        <h1 className="font-display mt-2 text-2xl font-semibold text-ink">Google sign-in isn&apos;t configured yet</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          This app requires Google login with cloud saves. Firebase environment variables are missing in this build, so
          anonymous local-only play is disabled to protect your data.
        </p>
        <div className="mt-5 rounded-2xl border border-line bg-surface-subtle/60 p-4">
          <p className="text-xs font-semibold text-ink">Set these public environment variables and redeploy:</p>
          <ul className="tabular mt-2 space-y-1 text-xs text-ink-muted">
            <li>NEXT_PUBLIC_FIREBASE_API_KEY</li>
            <li>NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN</li>
            <li>NEXT_PUBLIC_FIREBASE_PROJECT_ID</li>
            <li>NEXT_PUBLIC_FIREBASE_APP_ID</li>
          </ul>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-ink-muted">
          See <code className="font-semibold text-ink">README.md</code> (&ldquo;Google Login &amp; Cloud Saves Setup&rdquo;) and{" "}
          <code className="font-semibold text-ink">.env.local.example</code> for the 5-minute Firebase Console steps, and{" "}
          <code className="font-semibold text-ink">firestore.rules</code> for the database rules.
        </p>
      </div>
    </div>
  );
}
