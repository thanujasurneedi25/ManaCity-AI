import { ArrowRight, Calendar, CopyCheck, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { CategoryBadge } from "@/components/complaints/CategoryBadge";
import { PriorityBadge } from "@/components/complaints/PriorityBadge";
import { StatusBadge } from "@/components/complaints/StatusBadge";
import { StatusStageBar } from "@/components/complaints/StatusTimeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/utils";
import type { Complaint } from "@/types/complaint";

export function ComplaintCard({ complaint }: { complaint: Complaint }) {
  return (
    <Card className="group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row">
          <Link
            to={`/complaints/${complaint.id}`}
            className="block h-36 w-full shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-32 sm:w-44"
          >
            <img
              src={complaint.imageUrl}
              alt={complaint.imageAlt}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          </Link>

          <div className="flex flex-1 flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#1d4ed8] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                    {complaint.id}
                  </span>
                  {complaint.isDemoData && (
                    <Badge variant="outline">Demo Record</Badge>
                  )}
                  <CategoryBadge category={complaint.category} />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {complaint.isPotentialDuplicate && (
                    <Badge variant="warning">
                      <CopyCheck className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {complaint.duplicateStatus === "Confirmed Duplicate"
                          ? "Confirmed Duplicate"
                          : "Similar Report Flagged"}
                      </span>
                    </Badge>
                  )}
                  <PriorityBadge priority={complaint.priority} />
                  <StatusBadge status={complaint.status} />
                </div>
              </div>

              <Link
                to={`/complaints/${complaint.id}`}
                className="block font-display text-lg font-bold text-[#0b1f3a] transition-colors group-hover:text-[#1d4ed8]"
              >
                {complaint.title}
              </Link>

              <p className="line-clamp-2 text-sm text-slate-600">
                {complaint.description}
              </p>
            </div>

            <div className="pt-1">
              <StatusStageBar status={complaint.status} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                  {complaint.locality} • {complaint.landmark}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  Updated {formatRelativeTime(complaint.updatedAt)}
                </span>
              </div>

              <Button asChild size="sm" variant="secondary">
                <Link to={`/complaints/${complaint.id}`}>
                  <span>Track &amp; Details</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
