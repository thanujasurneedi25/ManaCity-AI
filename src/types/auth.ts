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

export interface AdminSetupOtpInput {
  fullName: string;
  email: string;
}

export interface AdminOtpVerifyPasswordInput {
  email: string;
  otpCode: string;
  password: string;
  confirmPassword: string;
}

export interface OtpDispatchResult {
  message: string;
  email: string;
  expiresInMinutes: number;
  deliveryMode: "email" | "demo";
  demoOtp?: string | null;
}

export interface AdminPasswordResetResult {
  message: string;
  email: string;
}
