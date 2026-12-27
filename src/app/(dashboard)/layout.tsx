import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { SetupNotice } from "@/components/shared/setup-notice";
import type { NotificationItem } from "@/types/database";

async function DashboardShellLoader({ children }: { children: React.ReactNode }) {
  await io();
  const { supabase, user, configured } = await requireUser();

  if (!configured) {
    return <SetupNotice />;
  }

  if (!user || !supabase) {
    redirect("/login");
  }

  const [{ data: profile }, { data: prefs }, { data: notifications }] = await Promise.all([
    supabase.from("profiles").select("full_name, target_role, email").eq("id", user.id).maybeSingle(),
    supabase.from("study_preferences").select("theme").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  return (
    <AppShell
      userEmail={profile?.email || user.email || ""}
      userName={profile?.full_name || user.user_metadata?.full_name || "Engineer"}
      targetRole={profile?.target_role || "Software Engineer II / Full Stack"}
      initialTheme={(prefs?.theme as "dark" | "light" | "system") || "dark"}
      notifications={(notifications as NotificationItem[]) || []}
    >
      {children}
    </AppShell>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-sm text-[var(--fg-muted)]">
          Loading SwitchReady workspace...
        </div>
      }
    >
      <DashboardShellLoader>{children}</DashboardShellLoader>
    </Suspense>
  );
}
