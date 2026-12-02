import { CATEGORY_ICONS } from "@/data/categoryIcons";
import { cn } from "@/lib/utils";
import type { IssueCategory } from "@/types/complaint";

export function CategoryBadge({
  category,
  className,
}: {
  category: IssueCategory;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[category];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#0b1f3a] border border-blue-100",
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
      <span>{category}</span>
    </span>
  );
}
