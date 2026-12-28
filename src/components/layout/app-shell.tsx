"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Atom,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Code2,
  HelpCircle,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Map,
  Menu,
  Mic,
  Moon,
  NotebookPen,
  Repeat,
  Settings,
  Sun,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { NAV_GROUPS, NAV_ITEMS, type NavIconKey } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { SwitchLogo } from "@/components/shared/switch-logo";
import type { NotificationItem } from "@/types/database";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/features/notifications/actions";
import { GlobalAiTutor } from "@/components/layout/global-ai-tutor";

const ICONS: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Map,
  ListTodo,
  CalendarDays,
  Code2,
  HelpCircle,
  ClipboardCheck,
  Repeat,
  Mic,
  NotebookPen,
  BarChart3,
  Building2,
  User,
  Settings,
};

export interface AppShellProps {
  children: React.ReactNode;
  userEmail: string;
  userName: string;
  targetRole: string;
  initialTheme?: "dark" | "light" | "system";
  notifications: NotificationItem[];
}

export function AppShell({
  children,
  userEmail,
  userName,
  targetRole,
  initialTheme = "dark",
  notifications,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [theme, setTheme] = React.useState<"dark" | "light">(
    initialTheme === "light" ? "light" : "dark"
  );

  React.useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Signed out");
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out");
    }
  };

  const groups = (["core", "practice", "career", "account"] as const).map((key) => ({
    key,
    label: NAV_GROUPS[key],
    items: NAV_ITEMS.filter((i) => i.group === key),
  }));

  const renderNav = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-[var(--border)] px-4",
          collapsed && !isMobile ? "justify-center px-2" : "justify-between"
        )}
      >
        <Link href="/dashboard" className="overflow-hidden">
          <SwitchLogo
            compact={collapsed && !isMobile}
            subtitle="Career Prep OS"
            markClassName="h-8 w-8 shadow-md shadow-indigo-950/50"
          />
        </Link>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-[var(--fg-muted)] hover:bg-[var(--card-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1 text-[var(--fg-subtle)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {collapsed && !isMobile && (
        <button
          onClick={() => setCollapsed(false)}
          aria-label="Expand sidebar"
          className="mx-auto mt-2 flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      )}

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {groups.map((group) => (
          <div key={group.key}>
            {(!collapsed || isMobile) && (
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                {group.label}
              </div>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = ICONS[item.icon] ?? Atom;
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => {
                        if (isMobile) setMobileOpen(false);
                      }}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                        collapsed && !isMobile && "justify-center px-0",
                        active
                          ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                          : "border border-transparent text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)]"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {(!collapsed || isMobile) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border)] p-3">
        {(!collapsed || isMobile) && (
          <div className="mb-2.5 rounded-lg bg-[var(--card)] px-2.5 py-2">
            <div className="truncate text-xs font-semibold text-[var(--fg)]">{userName}</div>
            <div className="truncate text-[10px] text-[var(--fg-subtle)]">{userEmail}</div>
          </div>
        )}
        <button
          onClick={handleSignOut}
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--fg-muted)] hover:bg-rose-500/10 hover:text-rose-400 transition-colors cursor-pointer",
            collapsed && !isMobile && "justify-center px-0"
          )}
          title="Sign out"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-all duration-200 sticky top-0 h-screen",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {renderNav(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--border)] bg-[var(--surface)] shadow-2xl">
            {renderNav(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-[var(--border)] p-2 text-[var(--fg-muted)] hover:bg-[var(--card-hover)] md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden sm:block truncate text-xs text-[var(--fg-muted)]">
              Target:{" "}
              <span className="font-medium text-[var(--fg)]">{targetRole}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)] transition-colors cursor-pointer"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)] transition-colors cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--fg)]">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={async () => {
                          await markAllNotificationsReadAction();
                          router.refresh();
                        }}
                        className="text-[11px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--fg-subtle)]">
                      You&apos;re all caught up.
                    </p>
                  ) : (
                    <ul className="max-h-72 space-y-1.5 overflow-y-auto">
                      {notifications.map((n) => (
                        <li
                          key={n.id}
                          className={cn(
                            "rounded-lg border p-2.5 text-xs transition-colors",
                            n.is_read
                              ? "border-[var(--border-subtle)] bg-[var(--surface)]/50 text-[var(--fg-muted)]"
                              : "border-indigo-500/30 bg-indigo-500/10 text-[var(--fg)]"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-medium">{n.title}</div>
                            {!n.is_read && (
                              <button
                                onClick={async () => {
                                  await markNotificationReadAction(n.id);
                                  router.refresh();
                                }}
                                className="text-[10px] text-indigo-400 hover:underline shrink-0 cursor-pointer"
                              >
                                Read
                              </button>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">{n.message}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* AI Tutor — floating overlay available on every dashboard screen */}
      <GlobalAiTutor targetRole={targetRole} />

    </div>
  );
}
