import * as React from "react";
import { Loader2 } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/auth";

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center px-4">
        <div className="inline-flex items-center gap-2.5 rounded-2xl border border-blue-100 bg-white px-5 py-3 text-sm font-semibold text-[#0b1f3a] shadow-xs">
          <Loader2 className="h-4 w-4 animate-spin text-[#1d4ed8]" aria-hidden="true" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    const preferredRole: UserRole = allowedRoles.includes("citizen")
      ? "citizen"
      : "admin";
    const redirectTarget = encodeURIComponent(
      `${location.pathname}${location.search}`
    );
    return (
      <Navigate
        to={`/login?role=${preferredRole}&redirect=${redirectTarget}`}
        state={{
          from: `${location.pathname}${location.search}`,
          message:
            preferredRole === "admin"
              ? "Please sign in with an Administrator account to access the Admin Console."
              : "Please sign in as a Citizen to access your portal or submit a report.",
        }}
        replace
      />
    );
  }

  if (!allowedRoles.includes(user.role)) {
    if (user.role === "citizen" && allowedRoles.includes("admin")) {
      return <Navigate to="/unauthorized" replace />;
    }
    if (user.role === "admin") {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
