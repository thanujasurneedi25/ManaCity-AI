import { Check, CircleDot, XCircle } from "lucide-react";
import { cn, formatDateTime } from "@/lib/utils";
import type { ComplaintStatus, TimelineEvent } from "@/types/complaint";

const PROGRESS_STAGES: ComplaintStatus[] = [
  "Pending",
  "Under Review",
  "In Progress",
  "Resolved",
];

export function StatusStageBar({ status }: { status: ComplaintStatus }) {
  if (status === "Rejected") {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Complaint closed as Rejected — review remarks in timeline</span>
      </div>
    );
  }

  const activeIdx = PROGRESS_STAGES.indexOf(status);

  return (
    <ol
      aria-label="Complaint lifecycle progress"
      className="grid grid-cols-4 gap-2"
    >
      {PROGRESS_STAGES.map((stage, idx) => {
        const isDone = idx < activeIdx || status === "Resolved";
        const isCurrent = idx === activeIdx && status !== "Resolved";
        return (
          <li key={stage} className="flex flex-col gap-1.5">
            <div
              className={cn(
                "h-2 w-full rounded-full transition-colors",
                isDone
                  ? "bg-emerald-500"
                  : isCurrent
                    ? "bg-[#1d4ed8]"
                    : "bg-slate-200"
              )}
            />
            <span
              className={cn(
                "text-[11px] font-semibold leading-tight truncate",
                isDone
                  ? "text-emerald-700"
                  : isCurrent
                    ? "text-[#1d4ed8]"
                    : "text-slate-400"
              )}
            >
              {stage}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function StatusTimeline({
  events,
  currentStatus,
}: {
  events: TimelineEvent[];
  currentStatus: ComplaintStatus;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#0b1f3a]">
          Current Progress Stage
        </p>
        <StatusStageBar status={currentStatus} />
      </div>

      <ol className="relative space-y-6 border-l-2 border-blue-100 pl-6 ml-2.5">
        {events.map((event, index) => {
          const isLatest = index === events.length - 1;
          const isResolved = event.status === "Resolved";
          const isRejected = event.status === "Rejected";
          return (
            <li key={event.id} className="relative">
              <span
                className={cn(
                  "absolute -left-[33px] top-0.5 flex size-6 items-center justify-center rounded-full border-2 bg-white",
                  isRejected
                    ? "border-rose-600 bg-rose-600 text-white"
                    : isResolved
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : isLatest
                        ? "border-[#1d4ed8] bg-[#1d4ed8] text-white"
                        : "border-blue-300 text-[#1d4ed8]"
                )}
              >
                {isRejected ? (
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isResolved || !isLatest ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CircleDot className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>

              <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-sm font-bold text-[#0b1f3a]">
                    {event.title}
                  </p>
                  <time
                    dateTime={event.timestamp}
                    className="text-xs font-medium text-slate-500"
                  >
                    {formatDateTime(event.timestamp)}
                  </time>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {event.description}
                </p>
                <p className="mt-2 text-xs font-semibold text-[#1d4ed8]">
                  Updated by {event.actor}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
