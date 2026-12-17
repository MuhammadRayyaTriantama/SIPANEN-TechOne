import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { registerApiSessionCallbacks } from '../services/apiClient';
import { authService } from '../services/authService';
import type { LoginRequest, UserProfile } from '../services/types';

export interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  sessionMessage: string | null;
  login: (credentials: LoginRequest) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  clearSessionMessage: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

/** Menyediakan status autentikasi dari cookie httpOnly tanpa menyimpan token di storage browser */
export function AuthProvider({ children }: AuthProviderProps) {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  // Daftarkan callback penanganan 401 (sesi berakhir) dan 403 (wajib ganti password)
  useEffect(() => {
    return registerApiSessionCallbacks({
      onSessionExpired: (message) => {
        setUser(null);
        setSessionMessage(message);
        navigate('/login', { replace: true });
      },
      onPasswordChangeRequired: () => {
        setUser((prev) => (prev ? { ...prev, must_change_password: true } : prev));
        navigate('/akun?wajib=1', { replace: true });
      },
    });
  }, [navigate]);

  // Pulihkan sesi saat awal muat lewat GET /api/v1/me (otomatis refresh bila access token habis)
  useEffect(() => {
    let cancelled = false;
    async function bootstrapSession() {
      try {
        const profile = await authService.getMe({ skipSessionExpiredNotice: true });
        if (!cancelled) {
          setUser(profile);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }
    void bootstrapSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials: LoginRequest): Promise<UserProfile> => {
    setSessionMessage(null);
    const loginRes = await authService.login(credentials);
    try {
      const profile = await authService.getMe({ skipSessionExpiredNotice: true });
      setUser(profile);
      return profile;
    } catch {
      const fallbackProfile: UserProfile = {
        ...loginRes.user,
        phone: null,
      };
      setUser(fallbackProfile);
      return fallbackProfile;
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } catch {
      // Tetap bersihkan sesi lokal walau permintaan logout gagal
    } finally {
      setUser(null);
      setSessionMessage(null);
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const profile = await authService.getMe({ skipSessionExpiredNotice: true });
      setUser(profile);
      return profile;
    } catch {
      return null;
    }
  }, []);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      sessionMessage,
      login,
      logout,
      refreshProfile,
      clearSessionMessage,
    }),
    [user, isLoading, sessionMessage, login, logout, refreshProfile, clearSessionMessage],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Mengakses state dan aksi autentikasi SIPANEN */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  }
  return ctx;
}
