import { AlertOctagon, AlertTriangle, ArrowDown, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PriorityLevel } from "@/types/complaint";

const PRIORITY_STYLES: Record<
  PriorityLevel,
  {
    variant: "outline" | "info" | "warning" | "danger";
    icon: typeof Minus;
  }
> = {
  Low: { variant: "outline", icon: ArrowDown },
  Medium: { variant: "info", icon: Minus },
  High: { variant: "warning", icon: AlertTriangle },
  Critical: { variant: "danger", icon: AlertOctagon },
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: PriorityLevel;
  className?: string;
}) {
  const { variant, icon: Icon } = PRIORITY_STYLES[priority];
  return (
    <Badge variant={variant} className={className}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{priority}</span>
    </Badge>
  );
}
