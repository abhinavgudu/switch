"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { calculateTopicMastery } from "@/lib/services/mastery";
import { todayIsoDate } from "@/lib/utils";

async function recomputeTopicMastery(
  supabase: NonNullable<Awaited<ReturnType<typeof requireUser>>["supabase"]>,
  userId: string,
  topicId: string
) {
  const [{ data: subtopics }, { data: subProgress }, { data: existing }, { data: attempts }] =
    await Promise.all([
      supabase.from("subtopics").select("id").eq("topic_id", topicId),
      supabase
        .from("user_subtopic_progress")
        .select("subtopic_id, is_completed")
        .eq("user_id", userId)
        .eq("is_completed", true),
      supabase
        .from("user_topic_progress")
        .select("confidence_rating, revision_notes")
        .eq("user_id", userId)
        .eq("topic_id", topicId)
        .maybeSingle(),
      supabase
        .from("test_attempts")
        .select("topic_breakdown")
        .eq("user_id", userId)
        .eq("status", "submitted")
        .order("submitted_at", { ascending: false })
        .limit(10),
    ]);

  const subIds = new Set((subtopics ?? []).map((s) => s.id));
  const completedCount = (subProgress ?? []).filter((p) => subIds.has(p.subtopic_id)).length;

  let testAccuracy: number | null = null;
  for (const attempt of attempts ?? []) {
    const breakdown = (attempt.topic_breakdown ?? []) as Array<{
      topic_id: string;
      accuracy: number;
      total: number;
    }>;
    const hit = breakdown.find((b) => b.topic_id === topicId && b.total > 0);
    if (hit) {
      testAccuracy = Number(hit.accuracy);
      break;
    }
  }

  const mastery = calculateTopicMastery({
    subtopicsCompleted: completedCount,
    subtopicsTotal: subIds.size,
    confidenceRating: existing?.confidence_rating ?? null,
    testAccuracyPercent: testAccuracy,
  });

  await supabase.from("user_topic_progress").upsert(
    {
      user_id: userId,
      topic_id: topicId,
      status: mastery.status,
      mastery_score: mastery.score,
      confidence_rating: existing?.confidence_rating ?? null,
      revision_notes: existing?.revision_notes ?? null,
      last_studied_at: new Date().toISOString(),
      completed_at:
        mastery.status === "learned" || mastery.status === "mastered"
          ? new Date().toISOString()
          : null,
    },
    { onConflict: "user_id,topic_id" }
  );

  return mastery;
}

export async function toggleSubtopicAction(
  subtopicId: string,
  topicId: string,
  isCompleted: boolean
) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase.from("user_subtopic_progress").upsert(
    {
      user_id: user.id,
      subtopic_id: subtopicId,
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
    },
    { onConflict: "user_id,subtopic_id" }
  );
  if (error) return { error: error.message };

  const mastery = await recomputeTopicMastery(supabase, user.id, topicId);
  revalidatePath(`/roadmap/${topicId}`);
  revalidatePath("/roadmap");
  revalidatePath("/dashboard");
  return { success: true, mastery };
}

export async function updateTopicConfidenceAction(payload: {
  topicId: string;
  topicTitle: string;
  confidence: number;
  revisionNotes?: string;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const clamped = Math.max(1, Math.min(5, Math.round(payload.confidence)));
  const { error } = await supabase.from("user_topic_progress").upsert(
    {
      user_id: user.id,
      topic_id: payload.topicId,
      confidence_rating: clamped,
      revision_notes: payload.revisionNotes ?? null,
      last_studied_at: new Date().toISOString(),
    },
    { onConflict: "user_id,topic_id" }
  );
  if (error) return { error: error.message };

  const mastery = await recomputeTopicMastery(supabase, user.id, payload.topicId);

  // If low confidence, automatically enqueue in Revision Center
  if (clamped <= 2) {
    const tomorrow = new Date(`${todayIsoDate()}T12:00:00Z`);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    await supabase.from("revision_queue").upsert(
      {
        user_id: user.id,
        entity_type: "topic",
        entity_id: payload.topicId,
        title: payload.topicTitle,
        reason: "low_confidence",
        priority: "high",
        last_confidence: clamped,
        next_revision_date: tomorrow.toISOString().slice(0, 10),
        status: "pending",
      },
      { onConflict: "user_id,entity_type,entity_id" }
    );
  }

  revalidatePath(`/roadmap/${payload.topicId}`);
  revalidatePath("/roadmap");
  revalidatePath("/revision");
  revalidatePath("/dashboard");
  return { success: true, mastery };
}

export async function queueTopicForRevisionAction(topicId: string, title: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase.from("revision_queue").upsert(
    {
      user_id: user.id,
      entity_type: "topic",
      entity_id: topicId,
      title,
      reason: "manual",
      priority: "medium",
      next_revision_date: todayIsoDate(),
      status: "pending",
    },
    { onConflict: "user_id,entity_type,entity_id" }
  );
  if (error) return { error: error.message };

  revalidatePath("/revision");
  return { success: true };
}
