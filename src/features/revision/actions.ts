"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { calculateNextRevision, type ReviewOutcome } from "@/lib/services/spaced-repetition";
import { todayIsoDate } from "@/lib/utils";

export async function reviewRevisionItemAction(payload: {
  revisionId: string;
  outcome: ReviewOutcome;
  confidenceRating: number;
  notes?: string;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const [{ data: item }, { data: prefs }] = await Promise.all([
    supabase
      .from("revision_queue")
      .select("*")
      .eq("id", payload.revisionId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("study_preferences")
      .select("revision_intervals_days")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (!item) return { error: "Revision item not found" };

  const result = calculateNextRevision(
    item.interval_step,
    payload.outcome,
    payload.confidenceRating,
    prefs?.revision_intervals_days ?? undefined,
    todayIsoDate()
  );

  const [{ error: updErr }, { error: histErr }] = await Promise.all([
    supabase
      .from("revision_queue")
      .update({
        interval_step: result.nextIntervalStep,
        revision_count: (item.revision_count ?? 0) + 1,
        last_studied_at: new Date().toISOString(),
        next_revision_date: result.nextRevisionDate,
        last_confidence: payload.confidenceRating,
        status: "pending",
      })
      .eq("id", item.id)
      .eq("user_id", user.id),
    supabase.from("revision_history").insert({
      revision_id: item.id,
      user_id: user.id,
      confidence_rating: payload.confidenceRating,
      outcome: payload.outcome,
      notes: payload.notes?.trim() || null,
      previous_interval_step: item.interval_step,
      new_interval_step: result.nextIntervalStep,
      next_revision_date: result.nextRevisionDate,
    }),
  ]);

  if (updErr) return { error: updErr.message };
  if (histErr) return { error: histErr.message };

  revalidatePath("/revision");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return { success: true, nextDate: result.nextRevisionDate, intervalDays: result.intervalDays };
}

export async function addManualRevisionAction(payload: {
  title: string;
  technology_name?: string;
  priority: "low" | "medium" | "high" | "critical";
  next_revision_date: string;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase.from("revision_queue").insert({
    user_id: user.id,
    entity_type: "note",
    entity_id: crypto.randomUUID(),
    title: payload.title.trim(),
    technology_name: payload.technology_name?.trim() || null,
    reason: "manual",
    priority: payload.priority,
    next_revision_date: payload.next_revision_date,
    status: "pending",
  });
  if (error) return { error: error.message };

  revalidatePath("/revision");
  return { success: true };
}

export async function removeRevisionItemAction(id: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase
    .from("revision_queue")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/revision");
  return { success: true };
}
