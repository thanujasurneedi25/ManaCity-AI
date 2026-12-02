import {
  Construction,
  Droplets,
  Lightbulb,
  Trash2,
  Waves,
  type LucideIcon,
} from "lucide-react";
import type { IssueCategory } from "@/types/complaint";

export const CATEGORY_ICONS: Record<IssueCategory, LucideIcon> = {
  "Road Damage": Construction,
  "Garbage Management": Trash2,
  "Drainage Problems": Waves,
  "Streetlight Issues": Lightbulb,
  "Water Supply": Droplets,
};
