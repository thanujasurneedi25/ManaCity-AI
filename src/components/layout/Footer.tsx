import { Building2, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { ISSUE_CATEGORIES } from "@/types/complaint";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-800 bg-[#061326] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#1d4ed8] text-white">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="font-display text-lg font-extrabold text-white">
                ManaCity <span className="text-sky-400">AI</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              Building Smarter Cities Through Intelligent Civic Solutions.
              Connecting residents and municipal teams for faster, transparent
              urban issue resolution.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-800/70 bg-[#0b1f3a] px-3 py-1 text-xs font-medium text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>24×7 Civic Operations Portal</span>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Platform Portals
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-sky-300 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/#about"
                  className="hover:text-sky-300 transition-colors"
                >
                  About ManaCity AI
                </Link>
              </li>
              <li>
                <Link
                  to="/#how-it-works"
                  className="hover:text-sky-300 transition-colors"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  to="/report"
                  className="hover:text-sky-300 transition-colors"
                >
                  Report a Civic Issue
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="hover:text-sky-300 transition-colors"
                >
                  Citizen &amp; Admin Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Civic Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {ISSUE_CATEGORIES.map((category) => (
                <li key={category}>
                  <Link
                    to={`/report?category=${encodeURIComponent(category)}`}
                    className="hover:text-sky-300 transition-colors"
                  >
                    {category}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Civic Command Desk
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-sky-400"
                  aria-hidden="true"
                />
                <span>Smart Governance Hub, Municipal Tower, Sector 4</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone
                  className="h-4 w-4 shrink-0 text-sky-400"
                  aria-hidden="true"
                />
                <span>Helpline: 1800-425-CITY (Toll-Free)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail
                  className="h-4 w-4 shrink-0 text-sky-400"
                  aria-hidden="true"
                />
                <span>support@manacity.ai</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            © {CURRENT_YEAR} ManaCity AI – Smart Civic Issue Reporting
            and Management System. Phase 1 Frontend.
          </p>
          <p>Designed for transparent municipal governance</p>
        </div>
      </div>
    </footer>
  );
}
