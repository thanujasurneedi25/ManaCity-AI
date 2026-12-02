import * as React from "react";
import {
  BarChart3,
  Building2,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useComplaints } from "@/context/ComplaintContext";
import { cn } from "@/lib/utils";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { liveAnnouncement } = useComplaints();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const handleLogout = () => {
    navigate("/", { replace: true });
    logout();
  };

  const navLinks = [
    { label: "Operations Overview", to: "/admin", icon: LayoutDashboard, active: location.pathname === "/admin" && !location.hash },
    { label: "Category Analytics", to: "/admin#analytics", icon: BarChart3, active: location.hash === "#analytics" },
    { label: "All Complaints Queue", to: "/admin#queue", icon: ClipboardList, active: location.hash === "#queue" },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#061326] text-slate-200">
      <div className="space-y-6 p-5">
        {/* Brand */}
        <Link
          to="/admin"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 rounded-xl px-1 py-1"
        >
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#2563eb] text-white shadow-md">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-base font-extrabold text-white leading-none">
              ManaCity <span className="text-sky-400">Admin</span>
            </p>
            <p className="mt-1 text-[11px] font-medium text-blue-200/75">
              Municipal Command Center
            </p>
          </div>
        </Link>

        {/* Officer Badge */}
        <div className="rounded-2xl border border-blue-800/70 bg-[#0b1f3a] p-3.5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Authorized Officer</span>
          </div>
          <p className="text-sm font-bold text-white truncate">
            {user?.fullName}
          </p>
          <p className="text-[11px] text-blue-200/80 truncate">
            {user?.email || "Municipal Administrator"}
          </p>
        </div>

        {/* Navigation */}
        <nav aria-label="Admin Operations" className="space-y-1.5">
          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                  item.active
                    ? "bg-[#1d4ed8] text-white shadow-xs"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1.5 border-t border-white/10 pt-4">
          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            External
          </p>
          <Link
            to="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <span>Public Civic Site</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10 p-4">
        <Button
          type="button"
          onClick={handleLogout}
          className="w-full justify-center bg-white/10 text-white hover:bg-rose-600/90"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out of Admin</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-slate-100 text-slate-900">
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#0b1f3a] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to admin workspace
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-slate-800 lg:block">
        <div className="sticky top-0 h-dvh">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close admin sidebar"
              className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin navigation"
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0b1f3a] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-emerald-500" />
              <span className="font-display text-sm font-bold text-[#0b1f3a]">
                Municipal Operations Console
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-semibold text-sky-300">
              RBAC Role: ADMIN
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="lg:hidden"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </Button>
          </div>
        </header>

        <main id="main-content" className="flex-1">
          {children}
        </main>
      </div>

      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>
    </div>
  );
}
