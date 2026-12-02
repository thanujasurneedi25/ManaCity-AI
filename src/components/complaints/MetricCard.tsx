import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string | number;
  helperText?: string;
  icon: LucideIcon;
  tone?: "navy" | "blue" | "amber" | "emerald" | "rose";
  className?: string;
}

const TONE_MAP = {
  navy: "bg-[#0b1f3a] text-white",
  blue: "bg-blue-50 text-[#1d4ed8] border border-blue-200",
  amber: "bg-amber-50 text-amber-700 border border-amber-200",
  emerald: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  rose: "bg-rose-50 text-rose-700 border border-rose-200",
};

export function MetricCard({
  label,
  value,
  helperText,
  icon: Icon,
  tone = "blue",
  className,
}: MetricCardProps) {
  return (
    <Card
      className={cn(
        "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-blue-200",
        className
      )}
    >
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-600">{label}</p>
            <p className="font-display text-3xl font-extrabold tracking-tight text-[#0b1f3a]">
              {value}
            </p>
            {helperText && (
              <p className="text-xs font-medium text-slate-500 pt-0.5">
                {helperText}
              </p>
            )}
          </div>
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl",
              TONE_MAP[tone]
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
