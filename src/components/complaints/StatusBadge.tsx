import {
  CheckCircle2,
  Clock,
  FileSearch,
  Wrench,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ComplaintStatus } from "@/types/complaint";

const STATUS_STYLES: Record<
  ComplaintStatus,
  {
    variant: "default" | "info" | "warning" | "success" | "navy" | "danger";
    icon: typeof Clock;
  }
> = {
  Pending: { variant: "warning", icon: Clock },
  "Under Review": { variant: "info", icon: FileSearch },
  "In Progress": { variant: "navy", icon: Wrench },
  Resolved: { variant: "success", icon: CheckCircle2 },
  Rejected: { variant: "danger", icon: XCircle },
};

export function StatusBadge({
  status,
  className,
}: {
  status: ComplaintStatus;
  className?: string;
}) {
  const config = STATUS_STYLES[status] || STATUS_STYLES.Pending;
  const Icon = config.icon;
  return (
    <Badge variant={config.variant} className={className}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{status}</span>
    </Badge>
  );
}
