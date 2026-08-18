/**
 * Standard patient-portal convention — reinforces the access-controlled
 * feel even though real auth is out of scope here. See CLAUDE.md.
 */
export function ComplianceFooter() {
  return (
    <footer className="border-t border-border">
      <p className="mx-auto max-w-3xl px-4 py-4 text-center text-xs text-muted-2">
        For the identified patient only. Contact your care team if you believe you&apos;ve reached
        this page in error.
      </p>
    </footer>
  );
}
