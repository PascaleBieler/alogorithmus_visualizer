import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onUnauthorized } from '@/api/client';
import { api } from '@/api/endpoints';

export const AUTH_KEY = 'algorithmus_visualizer.auth';

interface Session {
  token: string;
  username: string;
  expiresAt: string;
}

interface AuthContextValue {
  session: Session | null;
  token: string | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadSession(): Session | null {
  try {
    const session = JSON.parse(localStorage.getItem(AUTH_KEY) ?? 'null') as Session | null;
    return session && new Date(session.expiresAt) > new Date() ? session : null;
  } catch {
    return null;
  }
}

/**
 * Keeps the login session (JWT) in localStorage. The token is sent manually in the
 * Authorization header, so the API is not vulnerable to CSRF like cookie sessions.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession);

  const store = useCallback((next: Session | null) => {
    if (next) localStorage.setItem(AUTH_KEY, JSON.stringify(next));
    else localStorage.removeItem(AUTH_KEY);
    setSession(next);
  }, []);

  const logout = useCallback(() => store(null), [store]);

  useEffect(() => {
    onUnauthorized(logout);
    return () => onUnauthorized(null);
  }, [logout]);

  useEffect(() => {
    if (!session) return;
    const timeout = setTimeout(logout, new Date(session.expiresAt).getTime() - Date.now());
    return () => clearTimeout(timeout);
  }, [session, logout]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.login(username, password);
    store({ token: res.token, username: res.user.username, expiresAt: res.expiresAt });
  }, [store]);

  const register = useCallback(async (username: string, password: string) => {
    await api.register(username, password);
    await login(username, password);
  }, [login]);

  const value = useMemo(
    () => ({ session, token: session?.token ?? null, login, register, logout }),
    [session, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Returns the current session and auth actions. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
