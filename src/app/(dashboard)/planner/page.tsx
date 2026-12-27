import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { PlannerBoard } from "@/components/planner/planner-board";
import { DAY_MODE_LABELS } from "@/config/navigation";
import { todayIsoDate } from "@/lib/utils";
import type { StudyTask, Topic } from "@/types/database";

async function PlannerContent({ dateParam }: { dateParam?: string }) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const today = todayIsoDate();
  const selectedDate =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : today;
  const dow = new Date(`${selectedDate}T12:00:00Z`).getUTCDay();

  const [{ data: tasks }, { data: missed }, { data: topics }, { data: schedule }, { data: exc }] =
    await Promise.all([
      supabase
        .from("study_tasks")
        .select("*")
        .eq("user_id", user.id)
        .eq("scheduled_date", selectedDate)
        .order("start_time", { nullsFirst: false })
        .order("sort_order"),
      supabase
        .from("study_tasks")
        .select("*")
        .eq("user_id", user.id)
        .lt("scheduled_date", today)
        .in("status", ["not_started", "in_progress"])
        .order("scheduled_date", { ascending: false })
        .limit(10),
      supabase.from("topics").select("id, title").order("sort_order"),
      supabase
        .from("work_schedules")
        .select("day_mode, target_study_minutes")
        .eq("user_id", user.id)
        .eq("day_of_week", dow)
        .maybeSingle(),
      supabase
        .from("user_schedule_exceptions")
        .select("day_mode, target_study_minutes")
        .eq("user_id", user.id)
        .eq("exception_date", selectedDate)
        .maybeSingle(),
    ]);

  const effectiveMode = exc?.day_mode ?? schedule?.day_mode ?? "wfo";
  const targetMinutes = exc?.target_study_minutes ?? schedule?.target_study_minutes ?? 140;

  return (
    <div>
      <PageHeader
        title="Daily Planner"
        description="Execute focused blocks, track actual vs estimated time, and recover missed tasks safely."
      />
      <PlannerBoard
        selectedDate={selectedDate}
        tasks={(tasks ?? []) as StudyTask[]}
        missedTasks={(missed ?? []) as StudyTask[]}
        topics={(topics ?? []) as Pick<Topic, "id" | "title">[]}
        dayModeLabel={DAY_MODE_LABELS[effectiveMode] ?? effectiveMode}
        targetMinutes={targetMinutes}
      />
    </div>
  );
}

export default async function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const sp = await searchParams;
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading planner...</div>}>
      <PlannerContent dateParam={sp.date} />
    </Suspense>
  );
}
