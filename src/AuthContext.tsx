import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './api';
import type { Role, User } from './types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: Role) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('nexus_token'));
  const [user, setUserState] = useState<User | null>(() => {
    const saved = localStorage.getItem('nexus_user');
    return saved ? (JSON.parse(saved) as User) : null;
  });
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [token]);

  function persist(nextToken: string, nextUser: User) {
    localStorage.setItem('nexus_token', nextToken);
    localStorage.setItem('nexus_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUserState(nextUser);
  }

  function setUser(nextUser: User) {
    localStorage.setItem('nexus_user', JSON.stringify(nextUser));
    setUserState(nextUser);
  }

  async function login(email: string, password: string) {
    const { data } = await api.post('/auth/login', { email, password });
    persist(data.token, data.user);
  }

  async function register(name: string, email: string, password: string, role: Role) {
    const { data } = await api.post('/auth/register', { name, email, password, role });
    persist(data.token, data.user);
  }

  function logout() {
    localStorage.removeItem('nexus_token');
    localStorage.removeItem('nexus_user');
    setToken(null);
    setUserState(null);
  }

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout, setUser }),
    [user, token, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
