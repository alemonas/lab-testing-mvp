const LOGIN_LATENCY_MS = 350;

/**
 * Fake login — no credentials, no server call. Resolves after a short
 * simulated delay so the button behaves like a real login request would.
 * Real authentication is explicitly out of scope for this build (see
 * app/client/CLAUDE.md's non-goals).
 */
export function login(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, LOGIN_LATENCY_MS));
}
