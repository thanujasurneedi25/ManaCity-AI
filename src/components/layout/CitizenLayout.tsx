import * as React from "react";
import {
  Building2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  UserCheck,
  X,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useComplaints } from "@/context/ComplaintContext";
import { cn } from "@/lib/utils";

const CITIZEN_NAV = [
  { label: "My Dashboard", to: "/citizen", icon: LayoutDashboard },
  { label: "Report an Issue", to: "/report", icon: PlusCircle },
  { label: "Public Home", to: "/", icon: Home },
];

export function CitizenLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { liveAnnouncement } = useComplaints();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleLogout = () => {
    navigate("/", { replace: true });
    logout();
  };

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-blue-50/50 via-slate-50 to-white text-slate-900">
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#1d4ed8] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to citizen workspace
      </a>

      <header className="sticky top-0 z-40 border-b border-blue-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link to="/citizen" className="flex items-center gap-2.5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#1d4ed8] text-white shadow-xs">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-base font-extrabold tracking-tight text-[#0b1f3a] leading-none">
                  ManaCity <span className="text-[#1d4ed8]">Citizen</span>
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  Resident Service Portal
                </span>
              </div>
            </Link>

            <nav aria-label="Citizen Portal" className="hidden md:flex items-center gap-1">
              {CITIZEN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    className={({ isActive }) =>
                      cn(
                        "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
                        isActive
                          ? "bg-blue-50 text-[#1d4ed8] ring-1 ring-blue-200"
                          : "text-slate-600 hover:bg-slate-100 hover:text-[#0b1f3a]"
                      )
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#0b1f3a]">
              <UserCheck className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
              <span>{user?.fullName}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close citizen menu" : "Open citizen menu"}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0b1f3a] md:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-blue-100 bg-white px-4 pb-4 pt-3 md:hidden space-y-2">
            <div className="rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#0b1f3a]">
              Signed in as {user?.fullName} ({user?.locality || "Resident"})
            </div>
            <nav aria-label="Mobile Citizen Portal" className="flex flex-col gap-1">
              {CITIZEN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold",
                        isActive
                          ? "bg-blue-50 text-[#1d4ed8]"
                          : "text-slate-700 hover:bg-slate-100"
                      )
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-center"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </Button>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        ManaCity AI Resident Portal • Citizen accounts can submit issues and
        track only their own complaints.
      </footer>

      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>
    </div>
  );
}
