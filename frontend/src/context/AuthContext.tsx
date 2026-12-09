import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { authService } from '../services/authService';
import { SESSION_EXPIRED_EVENT } from '../services/api';
import type { User } from '../types/auth';
import { AuthContext } from './authContextObject';

type RegisterInput = {
  name: string;
  email: string;
  password: string;
  role: 'COMPANY' | 'BUYER';
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Increments on every login, logout, or expiry. Late responses from an older
  // generation are ignored, so they cannot overwrite a newer sign-in.
  const generation = useRef(0);

  useEffect(() => {
    localStorage.removeItem('cb_token');
    const started = generation.current;

    authService
      .me()
      .then((u) => {
        if (generation.current === started) setUser(u);
      })
      .catch(() => {
        if (generation.current === started) setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const expire = () => {
      generation.current += 1;
      setUser(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, expire);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, expire);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login({ email, password });
    generation.current += 1;
    setUser(result.user);
    setLoading(false);
    return result.user;
  }, []);

  const register = useCallback(async (payload: RegisterInput) => {
    const result = await authService.register(payload);
    generation.current += 1;
    setUser(result.user);
    setLoading(false);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local state even if the server cannot be reached.
    }
    generation.current += 1;
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}