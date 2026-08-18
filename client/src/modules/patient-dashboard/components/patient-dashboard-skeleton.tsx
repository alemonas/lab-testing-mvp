// Stays calm and text-forward, matching the rest of the dashboard — no
// cartoonish illustrations or alarming color. See CLAUDE.md.
export function DashboardSkeleton() {
  return (
    <div aria-live="polite" aria-busy="true" className="space-y-6">
      <p className="text-sm text-muted">Loading patient dashboard…</p>
      <div className="h-48 animate-pulse rounded-xl border border-border bg-chip" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <div key={key} className="h-24 animate-pulse rounded-lg bg-chip" />
        ))}
      </div>
    </div>
  );
}
