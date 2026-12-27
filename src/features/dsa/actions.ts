"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { codingAttemptSchema } from "@/lib/validations";
import { todayIsoDate } from "@/lib/utils";

export async function saveCodingAttemptAction(raw: unknown, problemTitle?: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = codingAttemptSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid attempt data" };
  }

  const { error } = await supabase.from("coding_attempts").insert({
    user_id: user.id,
    ...parsed.data,
    solution_url: parsed.data.solution_url || null,
    next_revision_date: parsed.data.next_revision_date || null,
    time_taken_minutes: parsed.data.time_taken_minutes ?? null,
    confidence_rating: parsed.data.confidence_rating ?? null,
    attempted_at: new Date().toISOString(),
  });
  if (error) return { error: error.message };

  if (parsed.data.status === "needs_revision" || parsed.data.next_revision_date) {
    await supabase.from("revision_queue").upsert(
      {
        user_id: user.id,
        entity_type: "dsa_problem",
        entity_id: parsed.data.problem_id,
        title: problemTitle || "DSA Problem",
        technology_name: "DSA",
        reason: parsed.data.status === "needs_revision" ? "low_confidence" : "scheduled",
        priority: parsed.data.status === "needs_revision" ? "high" : "medium",
        next_revision_date: parsed.data.next_revision_date || todayIsoDate(),
        last_confidence: parsed.data.confidence_rating ?? null,
        status: "pending",
      },
      { onConflict: "user_id,entity_type,entity_id" }
    );
  }

  revalidatePath("/dsa");
  revalidatePath(`/dsa/${parsed.data.problem_id}`);
  revalidatePath("/revision");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return { success: true };
}

export async function scheduleDsaRetryAction(payload: {
  problemId: string;
  problemTitle: string;
  days: number;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const safeDays = Math.max(1, Math.min(90, Math.round(payload.days)));
  const targetDate = new Date(`${todayIsoDate()}T12:00:00Z`);
  targetDate.setUTCDate(targetDate.getUTCDate() + safeDays);
  const nextDate = targetDate.toISOString().slice(0, 10);

  const { error } = await supabase.from("revision_queue").upsert(
    {
      user_id: user.id,
      entity_type: "dsa_problem",
      entity_id: payload.problemId,
      title: payload.problemTitle,
      technology_name: "DSA",
      reason: "scheduled",
      priority: safeDays <= 7 ? "high" : "medium",
      next_revision_date: nextDate,
      status: "pending",
    },
    { onConflict: "user_id,entity_type,entity_id" }
  );

  if (error) return { error: error.message };

  revalidatePath("/revision");
  revalidatePath(`/dsa/${payload.problemId}`);
  revalidatePath("/dashboard");
  return { success: true, nextDate };
}
