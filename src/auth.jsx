import { createContext, useCallback, useContext, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api } from './api/api.js';

/* One session for the whole site. role: 'customer' | 'vendor' | 'rider' | 'admin' */
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export const HOME = { customer: '/', vendor: '/vendor', rider: '/delivery', admin: '/admin' };
export const ROLE_LABEL = { customer: 'Customer', vendor: 'Store partner', rider: 'Delivery partner', admin: 'Admin' };
const KEY = 'annigo_session';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } });
  const save = (s) => { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); setSession(s); };

  const login = useCallback(async (loginId, password) => {
    const s = await api('/api/auth/login', { method: 'POST', body: { login: loginId, password } });
    save(s); return s;
  }, []);
  const registerCustomer = useCallback(async (form) => {
    const s = await api('/api/customer/register', { method: 'POST', body: form });
    save(s); return s;
  }, []);
  const logout = useCallback(() => save(null), []);

  return <AuthCtx.Provider value={{ session, login, registerCustomer, logout }}>{children}</AuthCtx.Provider>;
}

/* Guards a route: not logged in → login page; logged in with another role → that role's home. */
export function RequireRole({ roles, children }) {
  const { session } = useAuth();
  const loc = useLocation();
  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (!roles.includes(session.role)) return <Navigate to={HOME[session.role]} replace />;
  return children;
}
