export type NavIconKey =
  | "LayoutDashboard"
  | "Map"
  | "ListTodo"
  | "CalendarDays"
  | "Code2"
  | "HelpCircle"
  | "ClipboardCheck"
  | "Repeat"
  | "Mic"
  | "NotebookPen"
  | "BarChart3"
  | "Building2"
  | "User"
  | "Settings";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  group: "core" | "practice" | "career" | "account";
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "LayoutDashboard", group: "core" },
  { label: "My Roadmap", href: "/roadmap", icon: "Map", group: "core" },
  { label: "Daily Planner", href: "/planner", icon: "ListTodo", group: "core" },
  { label: "Weekly Calendar", href: "/calendar", icon: "CalendarDays", group: "core" },
  { label: "DSA Practice", href: "/dsa", icon: "Code2", group: "practice" },
  { label: "Question Bank", href: "/questions", icon: "HelpCircle", group: "practice" },
  { label: "Knowledge Tests", href: "/tests", icon: "ClipboardCheck", group: "practice" },
  { label: "Revision Center", href: "/revision", icon: "Repeat", group: "practice" },
  { label: "Mock Interviews", href: "/mock-interviews", icon: "Mic", group: "career" },
  { label: "My Notes", href: "/notes", icon: "NotebookPen", group: "career" },
  { label: "Analytics", href: "/analytics", icon: "BarChart3", group: "career" },
  { label: "Company Prep", href: "/companies", icon: "Building2", group: "career" },
  { label: "My Profile", href: "/profile", icon: "User", group: "account" },
  { label: "Settings", href: "/settings", icon: "Settings", group: "account" },
];

export const NAV_GROUPS: Record<NavItem["group"], string> = {
  core: "Workspace",
  practice: "Practice & Assess",
  career: "Growth & Prep",
  account: "Account",
};

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const DAY_MODE_LABELS: Record<string, string> = {
  wfo: "Work from Office",
  wfh: "Work from Home",
  weekend_deep: "Weekend / Deep Study",
  weekend_light: "Weekend / Light Revision",
  holiday: "Holiday",
  leave: "Leave",
  paused: "Paused",
  extra_study: "Extra Study",
};

export const SOURCE_VERIFICATION_LABELS: Record<
  string,
  { label: string; description: string; tone: string }
> = {
  verified_experience: {
    label: "Verified Experience",
    description: "Directly logged from a completed interview.",
    tone: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
  },
  publicly_reported: {
    label: "Publicly Reported",
    description: "Referenced from public interview write-ups.",
    tone: "text-sky-400 bg-sky-500/10 border-sky-500/30",
  },
  community_reported: {
    label: "Community Reported",
    description: "Shared in community forums (unverified).",
    tone: "text-amber-400 bg-amber-500/10 border-amber-500/30",
  },
  role_based_practice: {
    label: "Role-Based Practice",
    description: "Recommended based on target role and stack.",
    tone: "text-indigo-400 bg-indigo-500/10 border-indigo-500/30",
  },
  ai_generated: {
    label: "AI Practice",
    description: "Synthesized practice prompt, not an actual company report.",
    tone: "text-violet-400 bg-violet-500/10 border-violet-500/30",
  },
};
