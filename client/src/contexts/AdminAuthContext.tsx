import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, setCsrfToken } from '../services/api';

interface Admin { email: string; name: string }
interface AuthState { admin: Admin | null; loading: boolean; login: (email: string, password: string) => Promise<void>; logout: () => Promise<void> }
const Ctx = createContext<AuthState | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<{ admin: Admin; csrfToken: string }>('/api/admin/auth/me')
      .then((r) => { setCsrfToken(r.csrfToken); setAdmin(r.admin); })
      .catch(() => setAdmin(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api.post<{ admin: Admin; csrfToken: string }>('/api/admin/auth/login', { email, password });
    setCsrfToken(r.csrfToken);
    setAdmin(r.admin);
  }, []);
  const logout = useCallback(async () => {
    await api.post('/api/admin/auth/logout').catch(() => undefined);
    setCsrfToken(null);
    setAdmin(null);
  }, []);

  return <Ctx.Provider value={{ admin, loading, login, logout }}>{children}</Ctx.Provider>;
}
export function useAdminAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAdminAuth fora do provider');
  return v;
}
