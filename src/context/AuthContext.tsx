import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, setUnauthorizedHandler } from '@/services/api';
import { authService } from '@/services/authService';
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from '@/types/auth';

const GUEST_MODE_KEY = 'studyos.guestMode.v1';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  isGuestMode: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthUser>;
  refreshUser: () => Promise<void>;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function readGuestFlag(): boolean {
  try {
    return window.localStorage.getItem(GUEST_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeGuestFlag(enabled: boolean): void {
  try {
    if (enabled) window.localStorage.setItem(GUEST_MODE_KEY, 'true');
    else window.localStorage.removeItem(GUEST_MODE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [isGuestMode, setIsGuestMode] = useState<boolean>(readGuestFlag);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setStatus('unauthenticated');
      setSessionNotice('Your session expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // Restore cookie-backed session on initial load
  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        const data = await authService.getCurrentUser();
        if (!cancelled) {
          setUser(data.user);
          setStatus('authenticated');
          setIsGuestMode(false);
          writeGuestFlag(false);
        }
      } catch (err) {
        if (!cancelled) {
          setUser(null);
          setStatus('unauthenticated');
          // Do not alarm unauthenticated visitors on expected 401/offline state
          if (err instanceof ApiError && err.status !== 401 && err.status !== 0 && err.status < 500) {
            setSessionNotice(err.message);
          }
        }
      }
    }
    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const data = await authService.login(payload);
    setUser(data.user);
    setStatus('authenticated');
    setIsGuestMode(false);
    writeGuestFlag(false);
    setSessionNotice(null);
    return data.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const data = await authService.register(payload);
    setUser(data.user);
    setStatus('authenticated');
    setIsGuestMode(false);
    writeGuestFlag(false);
    setSessionNotice(null);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setStatus('unauthenticated');
      setIsGuestMode(false);
      writeGuestFlag(false);
    }
  }, []);

  const updateProfile = useCallback(async (payload: UpdateProfilePayload) => {
    const data = await authService.updateProfile(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const refreshUser = useCallback(async () => {
    const data = await authService.getCurrentUser();
    setUser(data.user);
    setStatus('authenticated');
  }, []);

  const enterGuestMode = useCallback(() => {
    setIsGuestMode(true);
    writeGuestFlag(true);
    setSessionNotice(null);
  }, []);

  const exitGuestMode = useCallback(() => {
    setIsGuestMode(false);
    writeGuestFlag(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isGuestMode,
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
      updateProfile,
      refreshUser,
      enterGuestMode,
      exitGuestMode,
    }),
    [
      user,
      status,
      isGuestMode,
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
      updateProfile,
      refreshUser,
      enterGuestMode,
      exitGuestMode,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
