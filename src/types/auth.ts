export type UserRole = "citizen" | "admin";

export interface AuthUser {
  id: number | string;
  fullName: string;
  email: string;
  role: UserRole;
  locality?: string | null;
  createdAt?: string;
}

export interface AuthSession {
  accessToken: string;
  tokenType: "bearer";
  expiresAt: string;
  user: AuthUser;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface CitizenRegisterInput {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  locality: string;
}
