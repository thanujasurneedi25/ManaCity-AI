import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";

export function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <Card className="border-rose-200 p-8 sm:p-10">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-widest text-rose-600">
          403 • Access Restricted
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0b1f3a] sm:text-3xl">
          Administrator Authorization Required
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {user?.role === "citizen"
            ? "You are currently signed in with a Citizen account. Municipal administration tools, citywide queues, and status mutation endpoints are strictly restricted to authorized administrators."
            : "You do not have permission to view the requested administrative resource."}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary">
            <Link to={user?.role === "admin" ? "/admin" : "/citizen"}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>
                {user?.role === "admin"
                  ? "Return to Admin Console"
                  : "Go to Citizen Dashboard"}
              </span>
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Public Home</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
