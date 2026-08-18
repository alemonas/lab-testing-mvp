import { NavLink } from 'react-router-dom';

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

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return `rounded-md px-2 py-1 text-xs font-medium ${
    isActive ? 'bg-chip text-ink' : 'text-muted hover:text-ink'
  }`;
}

/**
 * App chrome the raw mockup doesn't have — signals a secured clinical
 * record view rather than a bare content page. See CLAUDE.md's
 * "Healthcare-software feel" section. The Dashboard/Settings links move
 * between the two authenticated-feeling screens; there's no route guard
 * behind them (see CLAUDE.md's non-goals — real auth is out of scope).
 */
export function TopNav() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-ink">Lab Testing Platform</span>
          <span className="text-border" aria-hidden="true">
            |
          </span>
          <span className="flex items-center gap-1 text-xs font-medium text-muted">
            <ShieldIcon />
            Patient Portal
          </span>
        </div>
        <nav aria-label="Primary" className="flex items-center gap-1">
          <NavLink to="/dashboard" className={navLinkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/settings" className={navLinkClass}>
            Settings
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
