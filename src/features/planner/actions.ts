"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { studyTaskSchema } from "@/lib/validations";
import { generateDailyPlanTasks } from "@/lib/services/scheduling";
import type { TaskStatus, Topic, WorkSchedule } from "@/types/database";

export async function createTaskAction(raw: unknown) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = studyTaskSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid task input" };
  }

  const { error } = await supabase.from("study_tasks").insert({
    user_id: user.id,
    ...parsed.data,
    start_time: parsed.data.start_time || null,
    end_time: parsed.data.end_time || null,
    topic_id: parsed.data.topic_id || null,
    technology_id: parsed.data.technology_id || null,
  });

  if (error) return { error: error.message };
  revalidatePath("/planner");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateTaskStatusAction(taskId: string, status: TaskStatus) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase
    .from("study_tasks")
    .update({
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", taskId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/planner");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return { success: true };
}

export async function rescheduleTaskAction(taskId: string, newDate: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { data: existing } = await supabase
    .from("study_tasks")
    .select("scheduled_date")
    .eq("id", taskId)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("study_tasks")
    .update({
      rescheduled_from: existing?.scheduled_date ?? null,
      scheduled_date: newDate,
      status: "rescheduled",
    })
    .eq("id", taskId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/planner");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateTaskDurationAction(taskId: string, minutes: number) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const safe = Math.max(5, Math.min(480, Math.round(minutes)));
  const { error } = await supabase
    .from("study_tasks")
    .update({ estimated_minutes: safe })
    .eq("id", taskId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/planner");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteTaskAction(taskId: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase
    .from("study_tasks")
    .delete()
    .eq("id", taskId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/planner");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function logStudySessionAction(payload: {
  taskId: string | null;
  topicId: string | null;
  durationMinutes: number;
  mode: "focus" | "pomodoro_25" | "pomodoro_50" | "free";
  reflection: string;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const safeMins = Math.max(1, Math.min(600, Math.round(payload.durationMinutes)));

  const { error } = await supabase.from("study_sessions").insert({
    user_id: user.id,
    task_id: payload.taskId,
    topic_id: payload.topicId,
    started_at: new Date(Date.now() - safeMins * 60 * 1000).toISOString(),
    ended_at: new Date().toISOString(),
    duration_minutes: safeMins,
    mode: payload.mode,
    reflection: payload.reflection.trim() || null,
  });
  if (error) return { error: error.message };

  if (payload.taskId) {
    const { data: task } = await supabase
      .from("study_tasks")
      .select("actual_minutes, status")
      .eq("id", payload.taskId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (task) {
      await supabase
        .from("study_tasks")
        .update({
          actual_minutes: (task.actual_minutes ?? 0) + safeMins,
          reflection: payload.reflection.trim() || null,
          status: task.status === "not_started" ? "in_progress" : task.status,
        })
        .eq("id", payload.taskId)
        .eq("user_id", user.id);
    }
  }

  revalidatePath("/planner");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return { success: true };
}

export async function generateDailyPlanAction(dateIso: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const dayOfWeek = new Date(`${dateIso}T12:00:00Z`).getUTCDay();

  const [
    { data: profile },
    { data: prefs },
    { data: schedule },
    { data: exception },
    { data: existingTasks },
    { data: topics },
    { data: progress },
    { data: revisions },
  ] = await Promise.all([
    supabase.from("profiles").select("is_prep_paused").eq("id", user.id).maybeSingle(),
    supabase.from("study_preferences").select("daily_max_tasks").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("work_schedules")
      .select("*")
      .eq("user_id", user.id)
      .eq("day_of_week", dayOfWeek)
      .maybeSingle(),
    supabase
      .from("user_schedule_exceptions")
      .select("*")
      .eq("user_id", user.id)
      .eq("exception_date", dateIso)
      .maybeSingle(),
    supabase
      .from("study_tasks")
      .select("estimated_minutes, topic_id")
      .eq("user_id", user.id)
      .eq("scheduled_date", dateIso)
      .not("status", "in", "(skipped,rescheduled)"),
    supabase.from("topics").select("*").order("sort_order"),
    supabase.from("user_topic_progress").select("topic_id, status").eq("user_id", user.id),
    supabase
      .from("revision_queue")
      .select("id, title, priority, entity_id, entity_type")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .lte("next_revision_date", dateIso),
  ]);

  if (profile?.is_prep_paused) {
    return { error: "Preparation is currently paused in your profile settings." };
  }
  if (exception && ["holiday", "leave", "paused"].includes(exception.day_mode)) {
    return { error: `This date is marked as ${exception.day_mode}. No tasks auto-generated.` };
  }

  const doneTopics = new Set(
    (progress ?? [])
      .filter((p) => p.status === "learned" || p.status === "mastered")
      .map((p) => p.topic_id)
  );
  const alreadyScheduled = new Set((existingTasks ?? []).map((t) => t.topic_id).filter(Boolean));
  const pendingTopics = ((topics ?? []) as Topic[]).filter(
    (t) => !doneTopics.has(t.id) && !alreadyScheduled.has(t.id)
  );

  const existingMinutes = (existingTasks ?? []).reduce((sum, t) => sum + (t.estimated_minutes ?? 0), 0);

  const effectiveSchedule: WorkSchedule | null = schedule
    ? {
        ...(schedule as WorkSchedule),
        target_study_minutes: exception?.target_study_minutes ?? schedule.target_study_minutes,
      }
    : null;

  const drafts = generateDailyPlanTasks({
    date: dateIso,
    schedule: effectiveSchedule,
    isPaused: Boolean(profile?.is_prep_paused),
    maxTasks: prefs?.daily_max_tasks ?? 5,
    pendingTopics,
    dueRevisions: (revisions ?? []) as Array<{
      id: string;
      title: string;
      priority: "low" | "medium" | "high" | "critical";
      entity_id: string;
      entity_type: string;
    }>,
    existingTasksMinutes: existingMinutes,
  });

  if (drafts.length === 0) {
    return { error: "Daily budget is already full or no pending topics remain." };
  }

  const { error } = await supabase.from("study_tasks").insert(
    drafts.map((d, idx) => ({
      user_id: user.id,
      ...d,
      sort_order: idx,
    }))
  );
  if (error) return { error: error.message };

  revalidatePath("/planner");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { success: true, count: drafts.length };
}
