import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { SettingsClient } from "@/components/settings/settings-client";
import { DEFAULT_READINESS_WEIGHTS } from "@/lib/services/readiness";
import { DEFAULT_REVISION_INTERVALS } from "@/lib/services/spaced-repetition";
import type { StudyPreferences } from "@/types/database";

async function SettingsContent() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: studyPrefs }, { data: notifPrefs }] = await Promise.all([
    supabase.from("study_preferences").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("notification_preferences").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  const safeStudy: StudyPreferences = (studyPrefs as StudyPreferences) ?? {
    user_id: user.id,
    default_session_minutes: 45,
    pomodoro_focus_minutes: 25,
    pomodoro_break_minutes: 5,
    revision_intervals_days: DEFAULT_REVISION_INTERVALS,
    daily_max_tasks: 5,
    light_sunday: true,
    theme: "dark",
    timezone: "Asia/Kolkata",
    readiness_weights: DEFAULT_READINESS_WEIGHTS,
  };

  const safeNotif = notifPrefs ?? {
    daily_plan_reminder: true,
    upcoming_task_alerts: true,
    revision_due_alerts: true,
    overdue_task_alerts: true,
    weekly_test_reminder: true,
    mock_interview_reminder: true,
    milestone_alerts: true,
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Configure study engine defaults, spaced-repetition intervals, readiness weights, theme, and alerts."
      />
      <SettingsClient studyPrefs={safeStudy} notifPrefs={safeNotif} />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading settings...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
