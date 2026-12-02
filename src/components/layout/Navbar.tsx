import * as React from "react";
import {
  Building2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const PUBLIC_NAV_ITEMS = [
  { label: "Home", to: "/", hash: "" },
  { label: "About", to: "/#about", hash: "#about" },
  { label: "How It Works", to: "/#how-it-works", hash: "#how-it-works" },
  { label: "Report an Issue", to: "/report", hash: "" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isNavItemActive = (to: string, hash: string) => {
    if (hash) {
      return location.pathname === "/" && location.hash === hash;
    }
    if (to === "/") {
      return location.pathname === "/" && !location.hash;
    }
    return location.pathname === to;
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/", { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 rounded-xl py-1 pr-2 transition-opacity hover:opacity-90"
        >
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0b1f3a] to-[#1d4ed8] text-white shadow-sm">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-base font-extrabold tracking-tight text-[#0b1f3a] sm:text-lg leading-none">
              ManaCity <span className="text-[#1d4ed8]">AI</span>
            </span>
            <span className="text-[11px] font-medium text-slate-500 leading-tight hidden sm:block">
              Smart Civic Platform
            </span>
          </div>
        </Link>

        {/* Public Navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
          {PUBLIC_NAV_ITEMS.map((item) => {
            const active = isNavItemActive(item.to, item.hash);
            return (
              <Link
                key={item.label}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
                  active
                    ? "bg-blue-50 text-[#0b1f3a] after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-[#1d4ed8]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#0b1f3a]"
                )}
              >
                {item.label}
              </Link>
            );
          })}

          {!isAuthenticated && (
            <NavLink
              to="/login"
              className={({ isActive }) =>
                cn(
                  "relative rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-blue-50 text-[#0b1f3a] after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-[#1d4ed8]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#0b1f3a]"
                )
              }
            >
              Login
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {isAuthenticated && user ? (
            <>
              <Button asChild variant="secondary" size="sm">
                <Link to={user.role === "admin" ? "/admin" : "/citizen"}>
                  {user.role === "admin" ? (
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {user.role === "admin" ? "Admin Console" : "Citizen Dashboard"}
                  </span>
                </Link>
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Logout</span>
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="outline" size="sm">
                <Link to="/login">
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Login</span>
                </Link>
              </Button>
              <Button asChild variant="primary" size="sm">
                <Link to="/report">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Report an Issue</span>
                </Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-primary-nav"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0b1f3a] hover:bg-blue-50 md:hidden cursor-pointer"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-primary-nav"
          className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden"
        >
          <nav aria-label="Mobile Primary" className="flex flex-col gap-1.5">
            {PUBLIC_NAV_ITEMS.map((item) => {
              const active = isNavItemActive(item.to, item.hash);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors",
                    active
                      ? "border-l-4 border-[#1d4ed8] bg-blue-50 text-[#0b1f3a]"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {!isAuthenticated && (
              <NavLink
                to="/login"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors",
                    isActive
                      ? "border-l-4 border-[#1d4ed8] bg-blue-50 text-[#0b1f3a]"
                      : "text-slate-700 hover:bg-slate-100"
                  )
                }
              >
                <span>Login</span>
              </NavLink>
            )}
          </nav>

          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4">
            {isAuthenticated && user ? (
              <>
                <Button asChild variant="primary" className="w-full justify-center">
                  <Link
                    to={user.role === "admin" ? "/admin" : "/citizen"}
                    onClick={() => setMobileOpen(false)}
                  >
                    <span>
                      {user.role === "admin"
                        ? "Go to Admin Console"
                        : "Go to Citizen Dashboard"}
                    </span>
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-center"
                  onClick={handleLogout}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Logout</span>
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="primary" className="w-full justify-center">
                  <Link to="/report" onClick={() => setMobileOpen(false)}>
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Report an Issue</span>
                  </Link>
                </Button>
                <Button asChild variant="secondary" className="w-full justify-center">
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Citizen &amp; Admin Login</span>
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
