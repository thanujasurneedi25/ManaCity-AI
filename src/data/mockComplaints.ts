import type { IssueCategory } from "@/types/complaint";

export const CATEGORY_CONFIG: Record<
  IssueCategory,
  {
    description: string;
    department: string;
    slaHours: number;
    defaultImage: string;
    accentBg: string;
    accentText: string;
  }
> = {
  "Road Damage": {
    description:
      "Potholes, cracked asphalt, damaged speed breakers, and cave-ins affecting traffic safety.",
    department: "Roads & Infrastructure Division",
    slaHours: 48,
    defaultImage: "/issues/road-damage.svg",
    accentBg: "bg-blue-50",
    accentText: "text-[#1d4ed8]",
  },
  "Garbage Management": {
    description:
      "Overflowing public bins, missed door-to-door collection, and illegal roadside dumping.",
    department: "Sanitation & Solid Waste Wing",
    slaHours: 24,
    defaultImage: "/issues/garbage-management.svg",
    accentBg: "bg-sky-50",
    accentText: "text-sky-700",
  },
  "Drainage Problems": {
    description:
      "Blocked storm drains, overflowing manholes, stagnant waterlogging, and foul odor.",
    department: "Stormwater & Sewerage Cell",
    slaHours: 36,
    defaultImage: "/issues/drainage-problem.svg",
    accentBg: "bg-indigo-50",
    accentText: "text-indigo-700",
  },
  "Streetlight Issues": {
    description:
      "Non-functional LED poles, flickering lights, exposed wiring, and dark pedestrian zones.",
    department: "Urban Electrical & Lighting Grid",
    slaHours: 24,
    defaultImage: "/issues/streetlight-issue.svg",
    accentBg: "bg-amber-50",
    accentText: "text-amber-700",
  },
  "Water Supply": {
    description:
      "Burst distribution mains, low water pressure, contaminated supply, and leaking valves.",
    department: "Municipal Waterworks Board",
    slaHours: 18,
    defaultImage: "/issues/water-supply.svg",
    accentBg: "bg-cyan-50",
    accentText: "text-cyan-700",
  },
};

export const LOCALITIES = [
  "Madhapur",
  "Gachibowli",
  "Banjara Hills",
  "Jubilee Hills",
  "Kondapur",
  "Kukatpally",
  "Begumpet",
  "Indiranagar",
  "Secunderabad",
  "Ameerpet",
];
