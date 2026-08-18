import { Outlet } from 'react-router-dom';
import { TopNav } from './top-nav';
import { ComplianceFooter } from './compliance-footer';

/** Persistent chrome wrapping every route: nav + page content + compliance footer. */
export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <TopNav />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <ComplianceFooter />
    </div>
  );
}
