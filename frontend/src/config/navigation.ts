import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bell,
  Bot,
  CalendarCheck,
  Home,
  LayoutDashboard,
  Leaf,
  Lock,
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
    id: "overview",
    labelKey: "nav.groups.overview",
    items: [
      {
        id: "overview",
        labelKey: "nav.dashboard",
        href: "/overview",
        icon: LayoutDashboard,
        status: "available",
      },
      {
        id: "air",
        labelKey: "nav.airIntelligence",
        href: "/air-intelligence",
        icon: Wind,
        status: "available",
      },
    ],
  },
  {
    id: "household",
    labelKey: "nav.groups.household",
    items: [
      {
        id: "plan",
        labelKey: "nav.dailyPlan",
        href: "/daily-plan",
        icon: CalendarCheck,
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
        id: "indoor",
        labelKey: "nav.indoorAir",
        href: "/indoor-air",
        icon: Activity,
        status: "available",
      },
      {
        id: "household",
        labelKey: "nav.householdProfile",
        href: "/household",
        icon: Home,
        status: "available",
      },
    ],
  },
  {
    id: "intelligence",
    labelKey: "nav.groups.intelligence",
    items: [
      {
        id: "advisor",
        labelKey: "nav.aiAdvisor",
        href: "/ai-advisor",
        icon: Bot,
        status: "available",
      },
      {
        id: "impact",
        labelKey: "nav.commuteImpact",
        href: "/commute-impact",
        icon: Leaf,
        status: "available",
      },
    ],
  },
  {
    id: "community",
    labelKey: "nav.groups.community",
    items: [
      {
        id: "community",
        labelKey: "nav.community",
        href: "/community",
        icon: Users,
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
    id: "preferences",
    labelKey: "nav.groups.preferences",
    items: [
      {
        id: "settings",
        labelKey: "nav.settings",
        href: "/settings",
        icon: Settings,
        status: "available",
      },
      {
        id: "privacy",
        labelKey: "nav.privacy",
        href: "/settings#privacy",
        icon: Lock,
        status: "available",
      },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);
