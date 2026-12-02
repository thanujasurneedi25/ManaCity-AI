import * as React from "react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { useComplaints } from "@/context/ComplaintContext";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { liveAnnouncement } = useComplaints();

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#0b1f3a] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <Footer />

      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>
    </div>
  );
}
