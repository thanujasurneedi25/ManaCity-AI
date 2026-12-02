import * as React from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { AppLayout } from "@/components/layout/AppLayout";
import { CitizenLayout } from "@/components/layout/CitizenLayout";
import { useAuth } from "@/context/AuthContext";

export function RolePortalLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  if (user?.role === "admin") {
    return <AdminLayout>{children}</AdminLayout>;
  }
  if (user?.role === "citizen") {
    return <CitizenLayout>{children}</CitizenLayout>;
  }
  return <AppLayout>{children}</AppLayout>;
}
