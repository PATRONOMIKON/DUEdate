import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getCurrentUser, loginAccount, logoutAccount, registerAccount } from '../services/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expiresAt, setExpiresAt] = useState(null);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((session) => { if (active) { setUser(session.user); setExpiresAt(session.expiresAt); } })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!expiresAt) return undefined;
    const delay = Math.max(0, expiresAt - Date.now());
    const timeoutId = window.setTimeout(() => { setUser(null); setExpiresAt(null); }, delay);
    return () => window.clearTimeout(timeoutId);
  }, [expiresAt]);

  async function login(credentials) {
    const result = await loginAccount(credentials);
    setUser(result.user);
    setExpiresAt(result.expiresAt);
    return result.user;
  }

  async function register(credentials) {
    const result = await registerAccount(credentials);
    setUser(result.user);
    setExpiresAt(result.expiresAt);
    return result.user;
  }

  async function logout() {
    await logoutAccount();
    setUser(null);
    setExpiresAt(null);
  }

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
