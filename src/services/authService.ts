import { apiRequest } from "@/services/apiClient";
import type {
  AdminOtpVerifyPasswordInput,
  AdminPasswordResetResult,
  AdminSetupOtpInput,
  AuthSession,
  AuthUser,
  CitizenRegisterInput,
  LoginCredentials,
  OtpDispatchResult,
} from "@/types/auth";

const SESSION_STORAGE_KEY = "manacity-ai.auth-session.v2";

interface BackendUserDto {
  id: number;
  full_name: string;
  email: string;
  role: "citizen" | "admin";
  locality?: string | null;
  created_at: string;
}

interface BackendTokenDto {
  access_token: string;
  token_type: "bearer";
  expires_at: string;
  user: BackendUserDto;
}

interface BackendOtpDispatchDto {
  message: string;
  email: string;
  expires_in_minutes: number;
  delivery_mode: "email" | "demo";
  demo_otp?: string | null;
}

interface BackendAdminPasswordResetDto {
  message: string;
  email: string;
}

function mapUser(dto: BackendUserDto): AuthUser {
  return {
    id: dto.id,
    fullName: dto.full_name,
    email: dto.email,
    role: dto.role,
    locality: dto.locality ?? null,
    createdAt: dto.created_at,
  };
}

function mapSession(dto: BackendTokenDto): AuthSession {
  return {
    accessToken: dto.access_token,
    tokenType: dto.token_type,
    expiresAt: dto.expires_at,
    user: mapUser(dto.user),
  };
}

function mapOtpDispatch(dto: BackendOtpDispatchDto): OtpDispatchResult {
  return {
    message: dto.message,
    email: dto.email,
    expiresInMinutes: dto.expires_in_minutes,
    deliveryMode: dto.delivery_mode,
    demoOtp: dto.demo_otp ?? null,
  };
}

export function saveStoredSession(session: AuthSession) {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage failures
  }
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.user || !parsed?.accessToken) return null;
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearStoredSession() {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export async function registerCitizen(
  input: CitizenRegisterInput
): Promise<AuthSession> {
  const dto = await apiRequest<BackendTokenDto>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      full_name: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
      confirm_password: input.confirmPassword,
      locality: input.locality.trim() || null,
    }),
  });
  const session = mapSession(dto);
  saveStoredSession(session);
  return session;
}

export async function loginCitizen(
  credentials: LoginCredentials
): Promise<AuthSession> {
  const dto = await apiRequest<BackendTokenDto>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password,
      portal: "citizen",
    }),
  });
  const session = mapSession(dto);
  saveStoredSession(session);
  return session;
}

export async function loginAdmin(
  credentials: LoginCredentials
): Promise<AuthSession> {
  const dto = await apiRequest<BackendTokenDto>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password,
      portal: "admin",
    }),
  });
  const session = mapSession(dto);
  saveStoredSession(session);
  return session;
}

export async function requestAdminSetupOtp(
  input: AdminSetupOtpInput
): Promise<OtpDispatchResult> {
  const dto = await apiRequest<BackendOtpDispatchDto>(
    "/api/auth/admin/setup/request-otp",
    {
      method: "POST",
      body: JSON.stringify({
        full_name: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
      }),
    }
  );
  return mapOtpDispatch(dto);
}

export async function verifyAdminSetupOtp(
  input: AdminOtpVerifyPasswordInput
): Promise<AuthSession> {
  const dto = await apiRequest<BackendTokenDto>(
    "/api/auth/admin/setup/verify",
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email.trim().toLowerCase(),
        otp_code: input.otpCode.trim(),
        password: input.password,
        confirm_password: input.confirmPassword,
      }),
    }
  );
  const session = mapSession(dto);
  saveStoredSession(session);
  return session;
}

export async function requestAdminForgotPasswordOtp(
  email: string
): Promise<OtpDispatchResult> {
  const dto = await apiRequest<BackendOtpDispatchDto>(
    "/api/auth/admin/forgot-password/request-otp",
    {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
      }),
    }
  );
  return mapOtpDispatch(dto);
}

export async function verifyAdminForgotPasswordOtp(
  input: AdminOtpVerifyPasswordInput
): Promise<AdminPasswordResetResult> {
  return apiRequest<BackendAdminPasswordResetDto>(
    "/api/auth/admin/forgot-password/verify",
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email.trim().toLowerCase(),
        otp_code: input.otpCode.trim(),
        password: input.password,
        confirm_password: input.confirmPassword,
      }),
    }
  );
}

export async function fetchCurrentUser(accessToken: string): Promise<AuthUser> {
  const dto = await apiRequest<BackendUserDto>("/api/auth/me", {
    method: "GET",
    accessToken,
  });
  return mapUser(dto);
}
