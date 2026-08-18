interface DashboardErrorProps {
  message: string;
}

// Stays calm and text-forward, matching the rest of the dashboard — no
// alarming color, status conveyed via text. See CLAUDE.md.
export function DashboardError({ message }: DashboardErrorProps) {
  return (
    <div role="alert" className="rounded-xl border border-border bg-card p-5 text-sm text-muted">
      <p className="font-medium text-ink">We couldn&apos;t load this patient&apos;s dashboard.</p>
      <p className="mt-1">{message}</p>
    </div>
  );
}
