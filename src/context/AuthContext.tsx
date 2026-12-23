import * as React from "react";
import {
  clearStoredSession,
  fetchCurrentUser,
  getStoredSession,
  loginAdmin as authLoginAdmin,
  loginCitizen as authLoginCitizen,
  registerCitizen as authRegisterCitizen,
  saveStoredSession,
  verifyAdminSetupOtp as authVerifyAdminSetupOtp,
} from "@/services/authService";
import type {
  AdminOtpVerifyPasswordInput,
  AuthSession,
  AuthUser,
  CitizenRegisterInput,
  LoginCredentials,
} from "@/types/auth";

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  loginCitizen: (credentials: LoginCredentials) => Promise<AuthUser>;
  registerCitizen: (input: CitizenRegisterInput) => Promise<AuthUser>;
  loginAdmin: (credentials: LoginCredentials) => Promise<AuthUser>;
  completeAdminSetup: (input: AdminOtpVerifyPasswordInput) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<AuthSession | null>(
    getStoredSession
  );
  const [isInitializing, setIsInitializing] = React.useState<boolean>(() =>
    Boolean(getStoredSession())
  );

  // Validate stored JWT against GET /api/auth/me on initial mount
  React.useEffect(() => {
    let cancelled = false;
    const stored = getStoredSession();
    if (!stored) {
      setIsInitializing(false);
      return;
    }

    fetchCurrentUser(stored.accessToken)
      .then((verifiedUser) => {
        if (cancelled) return;
        const refreshedSession: AuthSession = { ...stored, user: verifiedUser };
        saveStoredSession(refreshedSession);
        setSession(refreshedSession);
      })
      .catch((err) => {
        if (cancelled) return;
        // Clear session if token is rejected (401/403)
        if (
          err &&
          typeof err === "object" &&
          "status" in err &&
          (err.status === 401 || err.status === 403)
        ) {
          clearStoredSession();
          setSession(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loginCitizen = React.useCallback(
    async (credentials: LoginCredentials) => {
      const next = await authLoginCitizen(credentials);
      setSession(next);
      return next.user;
    },
    []
  );

  const registerCitizen = React.useCallback(
    async (input: CitizenRegisterInput) => {
      const next = await authRegisterCitizen(input);
      setSession(next);
      return next.user;
    },
    []
  );

  const loginAdmin = React.useCallback(async (credentials: LoginCredentials) => {
    const next = await authLoginAdmin(credentials);
    setSession(next);
    return next.user;
  }, []);

  const completeAdminSetup = React.useCallback(
    async (input: AdminOtpVerifyPasswordInput) => {
      const next = await authVerifyAdminSetupOtp(input);
      setSession(next);
      return next.user;
    },
    []
  );

  const logout = React.useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      accessToken: session?.accessToken ?? null,
      isAuthenticated: Boolean(session?.user && session?.accessToken),
      isInitializing,
      loginCitizen,
      registerCitizen,
      loginAdmin,
      completeAdminSetup,
      logout,
    }),
    [
      session,
      isInitializing,
      loginCitizen,
      registerCitizen,
      loginAdmin,
      completeAdminSetup,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
