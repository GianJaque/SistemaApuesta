"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  api,
  ApiClientError,
  decodeJwtPayload,
  getAccessToken,
  getStoredUser,
  removeAccessToken,
  removeStoredUser,
  setAccessToken,
  setStoredUser,
  type StoredUser,
} from "@/lib/api";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    name: string
  ) => Promise<void>;
  logout: () => void;
}

// ---------------------------------------------------------------------------
// API response contracts (matching backend)
// ---------------------------------------------------------------------------

interface LoginResponse {
  access_token: string;
  token_type: "Bearer";
}

interface RegisterResponse {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

interface RefreshResponse {
  access_token: string;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // On mount: validate stored tokens and load user
  useEffect(() => {
    let cancelled = false;

    async function initAuth() {
      const token = getAccessToken();

      if (!token) {
        // No token — check if we have stored user info (e.g. from previous session)
        // but no valid token means we need to re-authenticate
        removeStoredUser();
        if (!cancelled) setIsLoading(false);
        return;
      }

      // Try to decode current token for immediate user display
      const payload = decodeJwtPayload(token);
      const stored = getStoredUser();

      if (payload && stored) {
        setUser({
          id: payload.sub || stored.id,
          email: payload.email || stored.email,
          name: stored.name,
        });
      }

      // Validate with refresh endpoint to get a fresh token
      try {
        const response = await api.post<RefreshResponse>("/auth/refresh");
        setAccessToken(response.access_token);

        // Update user from refreshed token
        const refreshedPayload = decodeJwtPayload(response.access_token);
        if (refreshedPayload) {
          setUser((prev) => ({
            id: refreshedPayload.sub || prev?.id || "",
            email: refreshedPayload.email || prev?.email || "",
            name: prev?.name || "",
          }));
        }
      } catch {
        // Refresh failed — tokens are invalid
        removeAccessToken();
        removeStoredUser();
        setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    initAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---------------------------------------------------------------------------
  // login
  // ---------------------------------------------------------------------------

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await api.post<LoginResponse>("/auth/login", {
        email,
        password,
      });

      setAccessToken(response.access_token);

      // Decode JWT to get user info
      const payload = decodeJwtPayload(response.access_token);
      const storedUser = getStoredUser();

      const newUser: User = {
        id: payload?.sub || "",
        email: payload?.email || email,
        name: storedUser?.name || "",
      };

      setStoredUser(newUser);
      setUser(newUser);
    },
    []
  );

  // ---------------------------------------------------------------------------
  // register
  // ---------------------------------------------------------------------------

  const register = useCallback(
    async (email: string, password: string, name: string) => {
      // Register returns user info but not tokens — we need to login after
      await api.post<RegisterResponse>("/auth/register", {
        email,
        password,
        name,
      });

      // Auto-login after successful registration
      await login(email, password);
    },
    [login]
  );

  // ---------------------------------------------------------------------------
  // logout
  // ---------------------------------------------------------------------------

  const logout = useCallback(() => {
    removeAccessToken();
    removeStoredUser();
    setUser(null);
    router.push("/login");
  }, [router]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
