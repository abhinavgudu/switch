"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";

export async function markNotificationReadAction(id: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function markAllNotificationsReadAction() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateNotificationPreferencesAction(prefs: {
  daily_plan_reminder: boolean;
  upcoming_task_alerts: boolean;
  revision_due_alerts: boolean;
  overdue_task_alerts: boolean;
  weekly_test_reminder: boolean;
  mock_interview_reminder: boolean;
  milestone_alerts: boolean;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };
  const { error } = await supabase
    .from("notification_preferences")
    .upsert({ user_id: user.id, ...prefs });
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { success: true };
}
