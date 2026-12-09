import { apiRequest } from "@/lib/api-client";
import type { AuthSessionResponse, UserResponse } from "@/types/api";

export interface LoginCredentials {
  email: string;
  password: string;
}

export function loginWithCredentials(
  credentials: LoginCredentials,
): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>("/api/auth/login", {
    method: "POST",
    body: credentials,
    skipAuth: true,
  });
}

export function logoutSession(): Promise<void> {
  return apiRequest<void>("/api/auth/logout", {
    method: "POST",
    skipAuth: true,
  });
}

export function fetchCurrentUser(): Promise<UserResponse> {
  return apiRequest<UserResponse>("/users/me", {
    method: "GET",
  });
}
