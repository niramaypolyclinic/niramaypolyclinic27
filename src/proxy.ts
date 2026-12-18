import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db-mode";
import { getDefaultDashboardForRole } from "@/lib/permissions";
import type { UserRole } from "@/types";

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

function withSecurityHeaders(res: NextResponse) {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    res.headers.set(k, v);
  }
  return res;
}

const authProxy = auth((req) => {
  const { pathname } = req.nextUrl;

  if (isDatabaseConfigured()) {
    const user = req.auth?.user;
    const isPortalRoute =
      pathname.startsWith("/admin") ||
      pathname.startsWith("/doctor") ||
      pathname.startsWith("/patient");

    if (isPortalRoute && !user) {
      const loginUrl = new URL("/auth/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return withSecurityHeaders(NextResponse.redirect(loginUrl));
    }

    if (user) {
      const role = user.role as UserRole;
      if (
        pathname.startsWith("/admin") &&
        role !== "ADMIN" &&
        role !== "STAFF"
      ) {
        return withSecurityHeaders(
          NextResponse.redirect(
            new URL(getDefaultDashboardForRole(role), req.url)
          )
        );
      }

      if (
        pathname.startsWith("/doctor") &&
        role !== "DOCTOR" &&
        role !== "ADMIN"
      ) {
        return withSecurityHeaders(
          NextResponse.redirect(
            new URL(getDefaultDashboardForRole(role), req.url)
          )
        );
      }

      if (
        pathname.startsWith("/patient") &&
        role !== "PATIENT" &&
        role !== "ADMIN"
      ) {
        return withSecurityHeaders(
          NextResponse.redirect(
            new URL(getDefaultDashboardForRole(role), req.url)
          )
        );
      }
    }
  }

  return withSecurityHeaders(NextResponse.next());
});

export function proxy(req: NextRequest, event: NextFetchEvent) {
  // Never run Auth.js middleware on /api/* — API handlers enforce their own auth/roles,
  // and intercepting /api/auth/* causes duplicate authjs.csrf-token cookies & MissingCSRF errors.
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return withSecurityHeaders(NextResponse.next());
  }
  return authProxy(req as never, event as never);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/doctor/:path*",
    "/patient/:path*",
    "/api/:path*",
  ],
};
