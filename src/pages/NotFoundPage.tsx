import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <Card className="p-8 sm:p-10">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8]">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-extrabold text-[#0b1f3a]">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you requested does not exist on the ManaCity AI portal.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Return Home</span>
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/citizen">Citizen Dashboard</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
