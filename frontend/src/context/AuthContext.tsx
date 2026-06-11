import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import * as authApi from "../api/auth";
import { isSessionExpiredError, setUnauthorizedHandler } from "../api/client";
import { clearToken, getToken, setToken } from "../api/token";
import type { SafeUser } from "../types";

interface AuthContextValue {
  user: SafeUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  bootstrapError: string | null;
  login: (email: string, senha: string) => Promise<void>;
  register: (input: authApi.RegisterInput) => Promise<void>;
  logout: () => void;
  retryBootstrap: () => void;
  updateUser: (user: SafeUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function AuthUnauthorizedHandler({ logout }: { logout: () => void }) {
  const navigate = useNavigate();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      navigate("/login", { replace: true });
    });

    return () => setUnauthorizedHandler(null);
  }, [logout, navigate]);

  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [isLoading, setIsLoading] = useState(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const logout = useCallback(() => {
    clearToken();
    setTokenState(null);
    setUser(null);
    setBootstrapError(null);
  }, []);

  const bootstrap = useCallback(async () => {
    const storedToken = getToken();
    if (!storedToken) {
      setBootstrapError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setBootstrapError(null);

    try {
      const me = await authApi.getMe();
      if (getToken() !== storedToken) return;
      setUser(me);
      setTokenState(storedToken);
      setBootstrapError(null);
    } catch (err) {
      if (getToken() !== storedToken) return;

      if (isSessionExpiredError(err)) {
        clearToken();
        setTokenState(null);
        setUser(null);
        setBootstrapError(null);
      } else {
        setTokenState(storedToken);
        setBootstrapError(
          err instanceof Error ? err.message : "Falha ao carregar sessão. Tente novamente.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const login = useCallback(async (email: string, senha: string) => {
    const result = await authApi.login({ email, senha });
    setToken(result.token);
    setTokenState(result.token);
    setUser(result.user);
  }, []);

  const register = useCallback(async (input: authApi.RegisterInput) => {
    const result = await authApi.register(input);
    setToken(result.token);
    setTokenState(result.token);
    setUser(result.user);
  }, []);

  const updateUser = useCallback((updated: SafeUser) => {
    setUser(updated);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: !!user && !!token,
      bootstrapError,
      login,
      register,
      logout,
      retryBootstrap: bootstrap,
      updateUser,
    }),
    [user, token, isLoading, bootstrapError, login, register, logout, bootstrap, updateUser],
  );

  return (
    <AuthContext.Provider value={value}>
      {!isLoading && <AuthUnauthorizedHandler logout={logout} />}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }
  return context;
}
