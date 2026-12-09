"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  loginWithCredentials,
  logoutSession,
  type LoginCredentials,
} from "@/features/auth/api";
import {
  refreshAccessToken,
  registerAuthHandlers,
  setAccessToken,
} from "@/lib/api-client";
import type { UserResponse } from "@/types/api";

export interface AuthContextValue {
  user: UserResponse | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  sessionExpired: boolean;
  login: (credentials: LoginCredentials) => Promise<UserResponse>;
  logout: () => Promise<void>;
  clearSessionExpired: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: ReactNode;
  /** Optional initial state override for tests */
  initialUser?: UserResponse | null;
  skipInitialRefresh?: boolean;
}

export function AuthProvider({
  children,
  initialUser = null,
  skipInitialRefresh = false,
}: AuthProviderProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserResponse | null>(initialUser);
  const [isLoading, setIsLoading] = useState<boolean>(!skipInitialRefresh);
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);

  useEffect(() => {
    registerAuthHandlers({
      onSessionRefreshed: (session) => {
        setUser(session.user);
        setSessionExpired(false);
      },
      onSessionExpired: () => {
        setUser((prev) => {
          if (prev) {
            setSessionExpired(true);
            router.replace("/login?reason=session_expired");
          }
          return null;
        });
        queryClient.clear();
      },
    });

    return () => {
      registerAuthHandlers({});
    };
  }, [queryClient, router]);

  useEffect(() => {
    if (skipInitialRefresh) {
      return;
    }

    let active = true;
    (async () => {
      const token = await refreshAccessToken();
      if (!active) return;
      if (!token) {
        setUser(null);
      }
      setIsLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [skipInitialRefresh]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const session = await loginWithCredentials(credentials);
    setAccessToken(session.accessToken);
    setUser(session.user);
    setSessionExpired(false);
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutSession();
    } finally {
      setAccessToken(null);
      setUser(null);
      setSessionExpired(false);
      queryClient.clear();
      router.replace("/login");
    }
  }, [queryClient, router]);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      sessionExpired,
      login,
      logout,
      clearSessionExpired,
    }),
    [user, isLoading, sessionExpired, login, logout, clearSessionExpired],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
