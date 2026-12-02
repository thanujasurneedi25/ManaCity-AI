import * as React from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  MapPin,
  PlusCircle,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { PriorityBadge } from "@/components/complaints/PriorityBadge";
import { StatusBadge } from "@/components/complaints/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { CATEGORY_CONFIG } from "@/data/mockComplaints";
import { CATEGORY_ICONS } from "@/data/categoryIcons";
import {
  ISSUE_CATEGORIES,
  type ComplaintStatus,
  type PriorityLevel,
} from "@/types/complaint";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Capture & Submit Issue",
    description:
      "Citizens report potholes, waste overflow, water leaks, or dark streetlights in under 60 seconds with landmark details and photo evidence.",
    icon: Send,
  },
  {
    step: "02",
    title: "Intelligent Triage & Routing",
    description:
      "Complaints are categorized, prioritized by civic safety impact, and routed straight to the responsible municipal engineering wing.",
    icon: Cpu,
  },
  {
    step: "03",
    title: "Track Transparent Resolution",
    description:
      "Follow every milestone in real time from field inspection to crew dispatch and verified completion on your citizen timeline.",
    icon: CheckCircle2,
  },
];

const PUBLIC_FEED_SHOWCASE: Array<{
  code: string;
  title: string;
  locality: string;
  status: ComplaintStatus;
  priority: PriorityLevel;
}> = [
  {
    code: "ROAD-WING",
    title: "Arterial asphalt patching & pothole restoration",
    locality: "Roads & Infrastructure Division",
    status: "In Progress",
    priority: "Critical",
  },
  {
    code: "WATER-WING",
    title: "24×7 distribution valve & pressure monitoring",
    locality: "Municipal Waterworks Board",
    status: "Under Review",
    priority: "High",
  },
  {
    code: "GRID-WING",
    title: "Smart LED streetlight relay & feeder restoration",
    locality: "Urban Electrical & Lighting Grid",
    status: "Resolved",
    priority: "Medium",
  },
];

export function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  React.useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }, [location.hash]);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#061326] via-[#0b1f3a] to-[#112d52] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#2563eb]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-10 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="space-y-6 lg:col-span-7 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-sky-200 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>ManaCity AI • Smart Civic Issue Management</span>
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.1]">
              Building Smarter Cities Through{" "}
              <span className="bg-gradient-to-r from-sky-300 to-blue-200 bg-clip-text text-transparent">
                Intelligent Civic Solutions.
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-blue-100/90 sm:text-lg">
              ManaCity AI unifies citizen reporting, automated municipal routing,
              and live resolution tracking into one transparent smart-city
              command platform.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Button
                asChild
                size="lg"
                className="bg-[#2563eb] text-white shadow-lg shadow-blue-950/50 hover:bg-[#1d4ed8]"
              >
                <Link to="/report">
                  <PlusCircle className="h-5 w-5" aria-hidden="true" />
                  <span>Report an Issue</span>
                </Link>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-blue-300/35 bg-white/10 text-white hover:bg-white/20 hover:border-blue-200"
              >
                <Link
                  to={
                    isAuthenticated && user
                      ? user.role === "admin"
                        ? "/admin"
                        : "/citizen"
                      : "/login?role=citizen"
                  }
                >
                  <span>
                    {isAuthenticated && user
                      ? user.role === "admin"
                        ? "Open Admin Console"
                        : "My Citizen Dashboard"
                      : "Citizen Login / Register"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>

              {!isAuthenticated && (
                <Button
                  asChild
                  size="lg"
                  variant="ghost"
                  className="text-sky-200 hover:bg-white/10 hover:text-white"
                >
                  <Link to="/login?role=admin">Admin Login</Link>
                </Button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6 sm:max-w-lg">
              <div>
                <p className="font-display text-2xl font-extrabold text-white">
                  18.4 hrs
                </p>
                <p className="text-xs text-blue-200">Avg. First Response</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-sky-300">
                  94.2%
                </p>
                <p className="text-xs text-blue-200">SLA Compliance</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-white">
                  150+
                </p>
                <p className="text-xs text-blue-200">Connected Wards</p>
              </div>
            </div>
          </div>

          {/* Live Smart City Workflow Preview */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-2.5 rounded-full bg-emerald-400" />
                  <span className="font-display text-sm font-bold text-white">
                    Civic Response Architecture
                  </span>
                </div>
                <span className="rounded-full bg-blue-500/30 px-2.5 py-0.5 text-xs font-semibold text-sky-200">
                  5 Active Wings
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {PUBLIC_FEED_SHOWCASE.map((item) => (
                  <div
                    key={item.code}
                    className="rounded-2xl border border-white/10 bg-white/95 p-4 text-slate-900 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#1d4ed8]">
                        {item.code}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1.5 line-clamp-1 font-display text-sm font-bold text-[#0b1f3a]">
                      {item.title}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                        {item.locality}
                      </span>
                      <PriorityBadge priority={item.priority} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between pt-2 text-xs text-blue-100">
                <span>Protected role-based citizen &amp; admin portals</span>
                <Link
                  to={
                    user?.role === "admin"
                      ? "/admin"
                      : user?.role === "citizen"
                        ? "/citizen"
                        : "/login"
                  }
                  className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-white"
                >
                  <span>{isAuthenticated ? "Open portal" : "Sign in to track"}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About ManaCity AI */}
      <section
        id="about"
        className="border-b border-slate-200/80 bg-white py-14"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-3 lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-widest text-[#1d4ed8]">
              About ManaCity AI
            </p>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0b1f3a] sm:text-3xl">
              Connecting Residents and Municipal Operations With Role-Driven Clarity
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              ManaCity AI bridges neighborhood reporting and municipal field
              execution. Residents submit verified civic issues and follow their
              own case timelines, while authorized municipal officers triage
              citywide queues, update statuses with remarks, and monitor ward SLAs.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5">
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
              <p className="font-display text-sm font-bold text-[#0b1f3a]">
                Dedicated Citizen Portal
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Private tracking for your submitted complaints, photo evidence,
                and real-time status milestones.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0b1f3a] p-4 text-white">
              <p className="font-display text-sm font-bold">
                Secured Admin Console
              </p>
              <p className="mt-1 text-xs leading-relaxed text-blue-100/85">
                Role-protected municipal analytics, priority filtering, and status
                dispatch controls.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#1d4ed8]">
            Streamlined Civic Workflow
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0b1f3a] sm:text-4xl">
            How ManaCity AI Works
          </h2>
          <p className="mt-3 text-base text-slate-600">
            From neighborhood observation to verified municipal action in three
            transparent steps.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.step}
                className="relative overflow-hidden border-slate-200 transition-all duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg"
              >
                <CardContent className="p-7">
                  <div className="flex items-center justify-between">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8] border border-blue-100">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className="font-display text-3xl font-extrabold text-blue-100">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold text-[#0b1f3a]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Civic Issue Categories */}
      <section
        id="categories"
        className="border-y border-slate-200/80 bg-gradient-to-b from-blue-50/60 to-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#1d4ed8]">
                Targeted Municipal Departments
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0b1f3a]">
                Civic Issue Categories
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
                Select a category below to immediately pre-fill and submit an
                issue report to the corresponding civic wing.
              </p>
            </div>
            <Button asChild variant="secondary">
              <Link to="/report">
                <span>Start Custom Report</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ISSUE_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category];
              const meta = CATEGORY_CONFIG[category];

              return (
                <Link
                  key={category}
                  to={`/report?category=${encodeURIComponent(category)}`}
                  className="group block rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#1d4ed8] hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8] border border-blue-100 transition-colors group-hover:bg-[#1d4ed8] group-hover:text-white">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      SLA {meta.slaHours}h
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-lg font-bold text-[#0b1f3a] group-hover:text-[#1d4ed8]">
                    {category}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {meta.description}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-semibold">
                    <span className="text-slate-500">{meta.department}</span>
                    <span className="inline-flex items-center gap-1 text-[#1d4ed8]">
                      Report
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Impact Statistics */}
      <section id="impact" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#0b1f3a] via-[#112d52] to-[#1a4073] p-8 text-white shadow-xl sm:p-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sky-300">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Measured Municipal Impact</span>
              </span>
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">
                Built for Speed, Accountability &amp; Citizen Trust
              </h2>
              <p className="text-sm leading-relaxed text-blue-100/90 sm:text-base">
                Smart city operations empower ward officers with clear priority
                queues while keeping citizens informed at every step.
              </p>
              <div className="pt-2">
                <Button
                  asChild
                  size="lg"
                  className="bg-white text-[#0b1f3a] hover:bg-blue-50"
                >
                  <Link to="/report">
                    <span>Submit Your First Report</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-7">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs">
                <Activity className="h-5 w-5 text-sky-300" aria-hidden="true" />
                <p className="mt-3 font-display text-3xl font-extrabold">
                  14,820+
                </p>
                <p className="mt-1 text-xs font-medium text-blue-100">
                  Civic Issues Resolved Citywide
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs">
                <Clock className="h-5 w-5 text-sky-300" aria-hidden="true" />
                <p className="mt-3 font-display text-3xl font-extrabold">
                  2.3x
                </p>
                <p className="mt-1 text-xs font-medium text-blue-100">
                  Faster Field Dispatch Turnaround
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs">
                <ShieldCheck
                  className="h-5 w-5 text-sky-300"
                  aria-hidden="true"
                />
                <p className="mt-3 font-display text-3xl font-extrabold">
                  96%
                </p>
                <p className="mt-1 text-xs font-medium text-blue-100">
                  Verified Resolution Transparency
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs">
                <CheckCircle2
                  className="h-5 w-5 text-sky-300"
                  aria-hidden="true"
                />
                <p className="mt-3 font-display text-3xl font-extrabold">
                  5 Wings
                </p>
                <p className="mt-1 text-xs font-medium text-blue-100">
                  Integrated Municipal Departments
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
