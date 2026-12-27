"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { profileSchema, workScheduleRowSchema } from "@/lib/validations";
import type { ReadinessWeights } from "@/types/database";

export async function updateProfileAction(raw: unknown) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid profile data" };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      ...parsed.data,
      expected_salary_min: parsed.data.expected_salary_min ?? null,
      expected_salary_max: parsed.data.expected_salary_max ?? null,
      target_switching_date: parsed.data.target_switching_date || null,
      paused_reason: parsed.data.paused_reason || null,
      onboarding_completed: true,
    })
    .eq("id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateWorkScheduleAction(rows: unknown[]) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const validated = [];
  for (const row of rows) {
    const parsed = workScheduleRowSchema.safeParse(row);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid schedule row" };
    }
    validated.push({
      user_id: user.id,
      ...parsed.data,
      office_start_time: parsed.data.office_start_time || null,
      office_end_time: parsed.data.office_end_time || null,
    });
  }

  const { error } = await supabase
    .from("work_schedules")
    .upsert(validated, { onConflict: "user_id,day_of_week" });

  if (error) return { error: error.message };
  revalidatePath("/profile");
  revalidatePath("/planner");
  revalidatePath("/calendar");
  return { success: true };
}

export async function addScheduleExceptionAction(payload: {
  exception_date: string;
  day_mode: "holiday" | "leave" | "wfh" | "wfo" | "paused" | "extra_study";
  target_study_minutes: number;
  note?: string;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase.from("user_schedule_exceptions").upsert(
    {
      user_id: user.id,
      exception_date: payload.exception_date,
      day_mode: payload.day_mode,
      target_study_minutes: Math.max(0, Math.min(720, payload.target_study_minutes)),
      note: payload.note?.trim() || null,
    },
    { onConflict: "user_id,exception_date" }
  );

  if (error) return { error: error.message };
  revalidatePath("/profile");
  revalidatePath("/calendar");
  revalidatePath("/planner");
  return { success: true };
}

export async function updateStudyPreferencesAction(prefs: {
  default_session_minutes: number;
  pomodoro_focus_minutes: number;
  pomodoro_break_minutes: number;
  revision_intervals_days: number[];
  daily_max_tasks: number;
  light_sunday: boolean;
  theme: "dark" | "light" | "system";
  timezone: string;
  readiness_weights: ReadinessWeights;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase
    .from("study_preferences")
    .upsert({ user_id: user.id, ...prefs });

  if (error) return { error: error.message };
  revalidatePath("/settings");
  revalidatePath("/analytics");
  revalidatePath("/", "layout");
  return { success: true };
}
