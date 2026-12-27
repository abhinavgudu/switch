"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { customTestSchema } from "@/lib/validations";

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function startTestAttemptAction(testId: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const [{ data: test }, { data: links }] = await Promise.all([
    supabase.from("tests").select("*").eq("id", testId).maybeSingle(),
    supabase
      .from("test_questions")
      .select("question_id, sort_order")
      .eq("test_id", testId)
      .order("sort_order"),
  ]);

  if (!test) return { error: "Test not found" };
  const qIds = (links ?? []).map((l) => l.question_id);
  if (qIds.length === 0) return { error: "This test has no questions attached yet." };

  const ordered = test.randomize_questions ? shuffleArray(qIds) : qIds;
  const expiresAt = new Date(Date.now() + test.duration_minutes * 60 * 1000).toISOString();

  const { data: attempt, error } = await supabase
    .from("test_attempts")
    .insert({
      user_id: user.id,
      test_id: test.id,
      status: "in_progress",
      question_order: ordered,
      total_questions: ordered.length,
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };
  revalidatePath("/tests");
  return { attemptId: attempt.id };
}

export async function createCustomTestAndStartAction(raw: unknown) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = customTestSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid test config" };
  }

  // Pull MCQ questions matching selected filters
  let query = supabase.from("questions").select("id").eq("question_type", "mcq");
  if (parsed.data.technology_id) {
    query = query.eq("technology_id", parsed.data.technology_id);
  }
  if (parsed.data.difficulty !== "mixed") {
    query = query.eq("difficulty", parsed.data.difficulty);
  }

  const { data: pool } = await query.limit(60);
  if (!pool || pool.length === 0) {
    return { error: "No MCQ questions match those filters yet. Try Mixed difficulty or All Technologies." };
  }

  const chosen = (parsed.data.randomize_questions ? shuffleArray(pool) : pool).slice(
    0,
    parsed.data.question_count
  );

  const { data: test, error: tErr } = await supabase
    .from("tests")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description || "Custom user-configured knowledge assessment.",
      category: parsed.data.category,
      technology_id: parsed.data.technology_id || null,
      difficulty: parsed.data.difficulty,
      duration_minutes: parsed.data.duration_minutes,
      negative_marking: parsed.data.negative_marking,
      randomize_questions: parsed.data.randomize_questions,
      is_published: true,
    })
    .select("id")
    .single();

  if (tErr || !test) return { error: tErr?.message ?? "Failed to create test" };

  const { error: qErr } = await supabase.from("test_questions").insert(
    chosen.map((q, idx) => ({
      test_id: test.id,
      question_id: q.id,
      sort_order: idx + 1,
      marks: 1,
    }))
  );
  if (qErr) return { error: qErr.message };

  return startTestAttemptAction(test.id);
}

export async function saveTestResponseAction(payload: {
  attemptId: string;
  questionId: string;
  selectedOptionId?: string | null;
  textResponse?: string | null;
  markedForReview?: boolean;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  // Ensure attempt is still in progress and belongs to user
  const { data: attempt } = await supabase
    .from("test_attempts")
    .select("status")
    .eq("id", payload.attemptId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!attempt || attempt.status !== "in_progress") {
    return { error: "This test attempt is already closed." };
  }

  const { error } = await supabase.from("test_responses").upsert(
    {
      attempt_id: payload.attemptId,
      user_id: user.id,
      question_id: payload.questionId,
      selected_option_id: payload.selectedOptionId ?? null,
      text_response: payload.textResponse ?? null,
      marked_for_review: payload.markedForReview ?? false,
    },
    { onConflict: "attempt_id,question_id" }
  );

  if (error) return { error: error.message };
  return { success: true };
}

export async function submitTestAttemptAction(attemptId: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  // Authoritative server-side scoring via SECURITY DEFINER PostgreSQL RPC
  const { data, error } = await supabase.rpc("submit_test_attempt", {
    p_attempt_id: attemptId,
  });

  if (error) return { error: error.message };
  revalidatePath("/tests");
  revalidatePath("/revision");
  revalidatePath("/analytics");
  revalidatePath("/dashboard");
  return { success: true, attempt: data };
}
