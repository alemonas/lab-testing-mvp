import { createContext } from 'react';

export interface AuthContextValue {
  isAuthenticated: boolean;
  login: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
