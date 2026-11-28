import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bell,
  Bot,
  CalendarCheck,
  Home,
  LayoutDashboard,
  Leaf,
  Settings,
  ShieldCheck,
  Users,
  Wind,
} from "lucide-react";

export interface NavItem {
  id: string;
  labelKey: string;
  href: string;
  icon: LucideIcon;
  /** "available" items are real routes; "planned" items are shown but never linked. */
  status: "available" | "planned";
}

export interface NavGroup {
  id: string;
  labelKey: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "main",
    labelKey: "nav.groups.main",
    items: [
      {
        id: "overview",
        labelKey: "nav.overview",
        href: "/overview",
        icon: LayoutDashboard,
        status: "available",
      },
      {
        id: "household",
        labelKey: "nav.household",
        href: "/household",
        icon: Home,
        status: "available",
      },
    ],
  },
  {
    id: "modules",
    labelKey: "nav.groups.modules",
    items: [
      {
        id: "air",
        labelKey: "nav.airIntelligence",
        href: "/air-intelligence",
        icon: Wind,
        status: "available",
      },
      {
        id: "plan",
        labelKey: "nav.dailyPlan",
        href: "/daily-plan",
        icon: CalendarCheck,
        status: "available",
      },
      {
        id: "indoor",
        labelKey: "nav.indoorAir",
        href: "/indoor-air",
        icon: Activity,
        status: "available",
      },
      {
        id: "family",
        labelKey: "nav.familyProtection",
        href: "/family-protection",
        icon: ShieldCheck,
        status: "available",
      },
      {
        id: "impact",
        labelKey: "nav.commuteImpact",
        href: "/commute-impact",
        icon: Leaf,
        status: "available",
      },
      {
        id: "community",
        labelKey: "nav.community",
        href: "/community",
        icon: Users,
        status: "available",
      },
      {
        id: "advisor",
        labelKey: "nav.aiAdvisor",
        href: "/ai-advisor",
        icon: Bot,
        status: "available",
      },
      {
        id: "notifications",
        labelKey: "nav.notifications",
        href: "/notifications",
        icon: Bell,
        status: "available",
      },
    ],
  },
  {
    id: "account",
    labelKey: "nav.groups.account",
    items: [
      {
        id: "settings",
        labelKey: "nav.settings",
        href: "/settings",
        icon: Settings,
        status: "available",
      },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);
