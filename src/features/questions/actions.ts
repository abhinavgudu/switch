"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { createQuestionSchema, userAnswerSchema } from "@/lib/validations";
import { todayIsoDate } from "@/lib/utils";
import type { QuestionSolution } from "@/types/database";

export async function saveUserAnswerAction(raw: unknown, questionTitle?: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = userAnswerSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid answer input" };
  }

  const { error } = await supabase.from("user_answers").upsert(
    {
      user_id: user.id,
      ...parsed.data,
      attempted_at: new Date().toISOString(),
    },
    { onConflict: "user_id,question_id" }
  );

  if (error) return { error: error.message };

  if (parsed.data.needs_revision || (parsed.data.confidence_rating && parsed.data.confidence_rating <= 2)) {
    await supabase.from("revision_queue").upsert(
      {
        user_id: user.id,
        entity_type: "question",
        entity_id: parsed.data.question_id,
        title: questionTitle || "Interview Question",
        reason: parsed.data.needs_revision ? "manual" : "low_confidence",
        priority: "high",
        last_confidence: parsed.data.confidence_rating ?? null,
        next_revision_date: todayIsoDate(),
        status: "pending",
      },
      { onConflict: "user_id,entity_type,entity_id" }
    );
  }

  revalidatePath(`/questions/${parsed.data.question_id}`);
  revalidatePath("/questions");
  revalidatePath("/revision");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function toggleBookmarkAction(
  entityType: "question" | "topic" | "dsa_problem" | "note",
  entityId: string
) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { data: existing } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", user.id)
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .maybeSingle();

  if (existing) {
    await supabase.from("bookmarks").delete().eq("id", existing.id).eq("user_id", user.id);
    revalidatePath("/questions");
    revalidatePath(`/questions/${entityId}`);
    return { bookmarked: false };
  }

  const { error } = await supabase.from("bookmarks").insert({
    user_id: user.id,
    entity_type: entityType,
    entity_id: entityId,
  });
  if (error) return { error: error.message };

  revalidatePath("/questions");
  revalidatePath(`/questions/${entityId}`);
  return { bookmarked: true };
}

export async function revealQuestionSolutionAction(
  questionId: string
): Promise<{ solution?: QuestionSolution; error?: string }> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { data, error } = await supabase.rpc("get_question_solution", {
    p_question_id: questionId,
  });
  if (error) return { error: error.message };

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { error: "No reference answer stored for this question." };
  return { solution: row as QuestionSolution };
}

function normalizeQuestionTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function createUserQuestionAction(raw: unknown) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = createQuestionSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid question data" };
  }

  const d = parsed.data;
  const normalizedTarget = normalizeQuestionTitle(d.title);

  // Prevent duplicate question titles
  const { data: existingRows } = await supabase
    .from("questions")
    .select("title")
    .limit(2000);
  const exists = (existingRows ?? []).some(
    (row) => normalizeQuestionTitle(row.title) === normalizedTarget
  );
  if (exists) {
    return { error: "Duplicate question: a question with this title already exists in the Question Bank." };
  }

  const { data, error } = await supabase.rpc("create_user_question", {
    p_technology_id: d.technology_id,
    p_topic_id: d.topic_id || null,
    p_title: d.title,
    p_description: d.description,
    p_difficulty: d.difficulty,
    p_question_type: d.question_type,
    p_interview_category: d.interview_category,
    p_code_example: d.code_example || null,
    p_code_language: d.code_language || null,
    p_follow_up_questions: d.follow_up_questions,
    p_expected_answer: d.expected_answer,
    p_detailed_explanation: d.detailed_explanation,
    p_common_mistakes: d.common_mistakes,
    p_options: d.question_type === "mcq" ? d.options : [],
    p_source_slug: null,
  });

  if (error) {
    if (error.code === "PGRST202" || error.message.includes("create_user_question")) {
      return {
        error:
          "Database migration missing: run supabase/migrations/0002_user_questions_rpc.sql in Supabase SQL Editor first.",
      };
    }
    return { error: error.message };
  }

  revalidatePath("/questions");
  revalidatePath("/dashboard");
  return { success: true, id: data as string };
}

export async function bulkCreateUserQuestionsAction(items: unknown[]) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  if (!Array.isArray(items) || items.length === 0) {
    return { error: "No questions selected to import." };
  }

  // Load existing normalized titles to prevent duplicates (against DB & inside same batch)
  const { data: existingRows } = await supabase
    .from("questions")
    .select("title")
    .limit(5000);
  const seenTitles = new Set<string>(
    (existingRows ?? []).map((r) => normalizeQuestionTitle(r.title))
  );

  let savedCount = 0;
  let duplicateCount = 0;
  const errors: string[] = [];

  for (let i = 0; i < items.length; i++) {
    const parsed = createQuestionSchema.safeParse(items[i]);
    if (!parsed.success) {
      errors.push(`#${i + 1}: ${parsed.error.issues[0]?.message ?? "Invalid format"}`);
      continue;
    }

    const d = parsed.data;
    const normTitle = normalizeQuestionTitle(d.title);
    if (seenTitles.has(normTitle)) {
      duplicateCount += 1;
      continue;
    }
    seenTitles.add(normTitle);

    const { error } = await supabase.rpc("create_user_question", {
      p_technology_id: d.technology_id,
      p_topic_id: d.topic_id || null,
      p_title: d.title,
      p_description: d.description,
      p_difficulty: d.difficulty,
      p_question_type: d.question_type,
      p_interview_category: d.interview_category,
      p_code_example: d.code_example || null,
      p_code_language: d.code_language || null,
      p_follow_up_questions: d.follow_up_questions,
      p_expected_answer: d.expected_answer,
      p_detailed_explanation: d.detailed_explanation,
      p_common_mistakes: d.common_mistakes,
      p_options: d.question_type === "mcq" ? d.options : [],
      p_source_slug: null,
    });

    if (error) {
      if (error.code === "PGRST202" || error.message.includes("create_user_question")) {
        return {
          error:
            "Database migration missing: run supabase/migrations/0002_user_questions_rpc.sql in Supabase SQL Editor first.",
        };
      }
      errors.push(`#${i + 1}: ${error.message}`);
    } else {
      savedCount += 1;
    }
  }

  revalidatePath("/questions");
  revalidatePath("/dashboard");

  if (savedCount === 0 && duplicateCount > 0 && errors.length === 0) {
    return {
      error: `All ${duplicateCount} question${duplicateCount === 1 ? "" : "s"} already exist in your Question Bank (duplicates skipped).`,
    };
  }
  if (savedCount === 0 && errors.length > 0) {
    return { error: errors[0] };
  }
  return { success: true, savedCount, duplicateCount, failedCount: errors.length, errors };
}
