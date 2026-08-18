import { useState, type ReactNode } from 'react';
import { login as loginRequest } from '../api/authentication.api';
import { AuthContext } from './auth-context';

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Session lives in memory only — never localStorage/sessionStorage — matching
 * this app's existing PHI-handling stance. A refresh resets it; that's fine
 * since nothing gates access on it (no route guard — see CLAUDE.md).
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  async function login() {
    await loginRequest();
    setIsAuthenticated(true);
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, login }}>{children}</AuthContext.Provider>
  );
}
