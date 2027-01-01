import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import {
  ApiError,
  getAuthenticatedUser,
  login as loginApi,
  type LoginRequest,
  type User,
} from '@/lib/api';
import {
  getStoredToken,
  removeRememberedEmail,
  removeStoredToken,
  setRememberedEmail,
  setStoredToken,
} from '@/lib/token-storage';

export interface LoginOptions {
  rememberMe?: boolean;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isHydrating: boolean;
  isSuperadmin: boolean;
  hasPermission: (permission: string) => boolean;
  setUserProfile: (nextUser: User) => void;
  login: (credentials: LoginRequest, options?: LoginOptions) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const savedToken = await getStoredToken();
        if (!savedToken) {
          return;
        }
        const profile = await getAuthenticatedUser(savedToken);
        if (active) {
          setToken(savedToken);
          setUser(profile);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          await removeStoredToken();
        }
      } finally {
        if (active) {
          setIsHydrating(false);
        }
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (credentials: LoginRequest, options: LoginOptions = {}) => {
      const { rememberMe = true } = options;
      const result = await loginApi(credentials);
      const nextToken = result.data.token;

      if (rememberMe) {
        await setStoredToken(nextToken);
        await setRememberedEmail(credentials.email);
      } else {
        await removeStoredToken();
        await removeRememberedEmail();
      }

      setToken(nextToken);

      try {
        const fullProfile = await getAuthenticatedUser(nextToken);
        setUser({
          ...fullProfile,
          role: fullProfile.role ?? result.data.user.role,
          permissions: fullProfile.permissions ?? result.data.user.permissions,
        });
      } catch {
        const now = new Date().toISOString();
        setUser({
          ...result.data.user,
          email_verified_at: null,
          created_at: now,
          updated_at: now,
        });
      }
    },
    []
  );

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const profile = await getAuthenticatedUser(token);
      setUser((prev) => ({
        ...profile,
        role: profile.role ?? prev?.role,
        permissions: profile.permissions ?? prev?.permissions,
      }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await removeStoredToken();
        setToken(null);
        setUser(null);
      }
      throw err;
    }
  }, [token]);

  const setUserProfile = useCallback((nextUser: User) => {
    setUser((prev) => ({
      ...nextUser,
      role: nextUser.role ?? prev?.role,
      permissions: nextUser.permissions ?? prev?.permissions,
    }));
  }, []);

  const logout = useCallback(async () => {
    await removeStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  const isSuperadmin = user?.role === 'superadmin';

  const hasPermission = useCallback(
    (permission: string) => {
      if (user?.role === 'superadmin') return true;
      return Boolean(user?.permissions?.includes(permission));
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isHydrating,
        isSuperadmin,
        hasPermission,
        setUserProfile,
        login,
        refreshUser,
        logout,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
