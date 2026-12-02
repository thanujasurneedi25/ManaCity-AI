import { apiRequest } from "@/services/apiClient";
import type {
  AuthSession,
  AuthUser,
  CitizenRegisterInput,
  LoginCredentials,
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

export async function fetchCurrentUser(accessToken: string): Promise<AuthUser> {
  const dto = await apiRequest<BackendUserDto>("/api/auth/me", {
    method: "GET",
    accessToken,
  });
  return mapUser(dto);
}
