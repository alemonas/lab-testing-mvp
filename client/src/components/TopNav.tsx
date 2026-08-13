function ShieldIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path
        d="M10 2 3 4.5v5c0 4.2 2.9 7.6 7 8.5 4.1-.9 7-4.3 7-8.5v-5L10 2Z"
        strokeLinejoin="round"
      />
      <path d="m7 10 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * App chrome the raw mockup doesn't have — signals a secured clinical
 * record view rather than a bare content page. See CLAUDE.md's
 * "Healthcare-software feel" section.
 */
export function TopNav() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
        <span className="text-sm font-semibold text-ink">Lab Testing Platform</span>
        <span className="text-border" aria-hidden="true">
          |
        </span>
        <span className="flex items-center gap-1 text-xs font-medium text-muted">
          <ShieldIcon />
          Patient Portal
        </span>
      </div>
    </header>
  );
}
