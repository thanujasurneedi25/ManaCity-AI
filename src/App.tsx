import * as React from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { AppLayout } from "@/components/layout/AppLayout";
import { CitizenLayout } from "@/components/layout/CitizenLayout";
import { RolePortalLayout } from "@/components/layout/RolePortalLayout";
import { AuthProvider } from "@/context/AuthContext";
import { ComplaintProvider } from "@/context/ComplaintContext";
import { AdminDashboard } from "@/pages/AdminDashboard";
import { CitizenDashboard } from "@/pages/CitizenDashboard";
import { ComplaintDetailsPage } from "@/pages/ComplaintDetailsPage";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { ReportIssuePage } from "@/pages/ReportIssuePage";
import { UnauthorizedPage } from "@/pages/UnauthorizedPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <AuthProvider>
      <ComplaintProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public Routes */}
            <Route
              path="/"
              element={
                <AppLayout>
                  <LandingPage />
                </AppLayout>
              }
            />
            <Route
              path="/login"
              element={
                <AppLayout>
                  <LoginPage />
                </AppLayout>
              }
            />
            <Route
              path="/unauthorized"
              element={
                <AppLayout>
                  <UnauthorizedPage />
                </AppLayout>
              }
            />

            {/* Citizen-Only Routes */}
            <Route
              path="/citizen"
              element={
                <ProtectedRoute allowedRoles={["citizen"]}>
                  <CitizenLayout>
                    <CitizenDashboard />
                  </CitizenLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/report"
              element={
                <ProtectedRoute allowedRoles={["citizen"]}>
                  <CitizenLayout>
                    <ReportIssuePage />
                  </CitizenLayout>
                </ProtectedRoute>
              }
            />

            {/* Admin-Only Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminLayout>
                    <AdminDashboard />
                  </AdminLayout>
                </ProtectedRoute>
              }
            />

            {/* Role-Aware Complaint Details Route (Citizen sees own; Admin sees all) */}
            <Route
              path="/complaints/:id"
              element={
                <ProtectedRoute allowedRoles={["citizen", "admin"]}>
                  <RolePortalLayout>
                    <ComplaintDetailsPage />
                  </RolePortalLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="*"
              element={
                <AppLayout>
                  <NotFoundPage />
                </AppLayout>
              }
            />
          </Routes>
        </BrowserRouter>
      </ComplaintProvider>
    </AuthProvider>
  );
}

export default App;
