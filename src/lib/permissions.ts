import { auth } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db-mode";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import type { UserRole } from "@/types";

export async function getAuthSession() {
  return auth();
}

/**
 * Enforces server-side authentication & role authorization when database/auth
 * is configured. Throws 401/403 DomainErrors handled by handleApiError().
 */
export async function requireRole(allowedRoles: UserRole[]) {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const session = await auth();
  if (!session?.user) {
    throw new UnauthorizedError("Please sign in to continue.");
  }

  if (!allowedRoles.includes(session.user.role)) {
    throw new ForbiddenError(
      `Role ${session.user.role} is not authorized for this resource.`
    );
  }

  return session;
}

export function getDefaultDashboardForRole(role: UserRole): string {
  switch (role) {
    case "ADMIN":
    case "STAFF":
      return "/admin/dashboard";
    case "DOCTOR":
      return "/doctor/dashboard";
    case "PATIENT":
    default:
      return "/patient/dashboard";
  }
}
