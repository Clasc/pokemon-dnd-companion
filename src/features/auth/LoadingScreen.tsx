export function LoadingScreen({ label = "Checking your session…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div
        role="status"
        className="flex items-center gap-3 rounded-3xl border border-line bg-surface px-6 py-5 shadow-card"
      >
        <span
          className="h-5 w-5 animate-spin rounded-full border-2 border-line-strong border-t-accent"
          aria-hidden="true"
        />
        <span className="text-sm font-medium text-ink">{label}</span>
      </div>
    </div>
  );
}
