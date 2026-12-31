import {
  BarChart3,
  BriefcaseBusiness,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Settings,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  description: string;
  /** Build phase in which this page gets its real features. */
  phase: number;
  /** What the page will do, shown until the real features exist. */
  highlights: string[];
};

export type NavGroup = { label: string; items: NavItem[] };

/** The one list that drives the sidebar, breadcrumbs, command palette and dashboard. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        description: "Your learning, projects and job search in one place.",
        phase: 3,
        highlights: ["Today's focus", "Study hours and streak", "Activity heatmap"],
      },
    ],
  },
  {
    label: "Workspace",
    items: [
      {
        title: "Study Tracker",
        href: "/study-tracker",
        icon: Timer,
        description: "Time your study sessions and see where the hours go.",
        phase: 3,
        highlights: [
          "A timer that survives a page refresh",
          "Session notes and understanding score",
          "History with filters and a calendar",
        ],
      },
      {
        title: "Daily Goals",
        href: "/goals",
        icon: Target,
        description: "Plan today, then review how it went.",
        phase: 3,
        highlights: [
          "Today, upcoming and overdue views",
          "End-of-day review",
          "Streak and consistency",
        ],
      },
      {
        title: "Skills",
        href: "/skills",
        icon: TrendingUp,
        description: "Track skill levels backed by practical evidence.",
        phase: 4,
        highlights: [
          "Five levels, from Beginner to Advanced",
          "Evidence needed to level up",
          "Radar chart by category",
        ],
      },
      {
        title: "Projects",
        href: "/projects",
        icon: FolderKanban,
        description: "Plan and ship your AI engineering projects.",
        phase: 4,
        highlights: [
          "Kanban board with drag and drop",
          "Milestones and deadlines",
          "GitHub and live links",
        ],
      },
      {
        title: "Job Applications",
        href: "/applications",
        icon: BriefcaseBusiness,
        description: "Follow every application from saved to offer.",
        phase: 4,
        highlights: [
          "Pipeline board and table",
          "Interview notes and follow-ups",
          "Resume version for each application",
        ],
      },
    ],
  },
  {
    label: "Insights",
    items: [
      {
        title: "Analytics",
        href: "/analytics",
        icon: BarChart3,
        description: "See trends in your learning, DSA and job search.",
        phase: 5,
        highlights: [
          "Study time by subject",
          "DSA problems by difficulty",
          "Application results",
        ],
      },
      {
        title: "Reports",
        href: "/reports",
        icon: FileText,
        description: "A weekly summary built from what you tracked.",
        phase: 5,
        highlights: ["Weekly accomplishments", "Suggested priorities", "PDF export"],
      },
    ],
  },
  {
    label: "Personal",
    items: [
      {
        title: "AI Career Assistant",
        href: "/assistant",
        icon: Sparkles,
        description: "Ask questions about your own progress and next steps.",
        phase: 6,
        highlights: [
          "Daily plans from your real goals",
          "Skill gap analysis",
          "Asks before changing anything",
        ],
      },
      {
        title: "Settings",
        href: "/settings",
        icon: Settings,
        description: "Make the workspace yours.",
        phase: 5,
        highlights: ["Profile and account", "Study goals and categories", "Data export"],
      },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

/** True for the page itself and anything below it, e.g. /projects/123 → Projects. */
export function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => isActiveRoute(pathname, item.href));
}

export function findNavGroup(pathname: string): NavGroup | undefined {
  return NAV_GROUPS.find((group) =>
    group.items.some((item) => isActiveRoute(pathname, item.href)),
  );
}

export function getNavItem(href: string): NavItem {
  const item = NAV_ITEMS.find((candidate) => candidate.href === href);
  if (!item) throw new Error(`No navigation item for "${href}"`);
  return item;
}
