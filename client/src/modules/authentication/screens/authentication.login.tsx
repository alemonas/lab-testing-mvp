import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../providers/use-auth';

export default function LoginScreen() {
  const { login } = useAuth();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const navigate = useNavigate();

  async function handleLogin() {
    setIsLoggingIn(true);
    await login();
    navigate('/dashboard');
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <div>
        <h1 className="text-lg font-semibold text-ink">Lab Testing Platform</h1>
        <p className="mt-1 text-sm text-muted">Sign in to view your patient dashboard.</p>
      </div>
      <button
        type="button"
        onClick={handleLogin}
        disabled={isLoggingIn}
        className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {isLoggingIn ? 'Logging in…' : 'Log in as Maria Alvarez'}
      </button>
    </div>
  );
}
