import type { UserRole } from "@/types/api";

export function isAdmin(role: UserRole | null | undefined): boolean {
  return role === "ADMIN";
}

export function isAnalyst(role: UserRole | null | undefined): boolean {
  return role === "ANALYST";
}

export function isViewer(role: UserRole | null | undefined): boolean {
  return role === "VIEWER";
}

/**
 * Operational writes: column mappings, imports, reconciliation runs,
 * divergence resolution, and manual matching.
 */
export function canWriteOperations(role: UserRole | null | undefined): boolean {
  return role === "ADMIN" || role === "ANALYST";
}

/**
 * Admin-only management: users and reconciliation configs.
 */
export function canManageUsers(role: UserRole | null | undefined): boolean {
  return role === "ADMIN";
}

export function canManageReconciliationConfigs(
  role: UserRole | null | undefined,
): boolean {
  return role === "ADMIN";
}

/**
 * ADMIN can list all users (GET /users) and assign divergences to anyone.
 * ANALYST can only self-assign via GET /users/me ("Assign to me").
 */
export function canAssignToAnyUser(role: UserRole | null | undefined): boolean {
  return role === "ADMIN";
}

export function canSelfAssignDivergence(
  role: UserRole | null | undefined,
): boolean {
  return role === "ADMIN" || role === "ANALYST";
}

export function hasRole(
  role: UserRole | null | undefined,
  allowedRoles: readonly UserRole[],
): boolean {
  if (!role) return false;
  return allowedRoles.includes(role);
}
