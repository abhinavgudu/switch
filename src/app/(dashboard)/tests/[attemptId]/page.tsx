import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { TestRunnerClient, type TestSessionQuestion } from "@/components/assessments/test-runner-client";
import type { Question, QuestionOption, TestAttempt } from "@/types/database";

async function TestAttemptLoader({ attemptId }: { attemptId: string }) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const { data: attempt } = await supabase
    .from("test_attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!attempt) notFound();
  const att = attempt as TestAttempt;

  if (att.status !== "in_progress") {
    redirect(`/tests/${attemptId}/results`);
  }

  const [{ data: test }, { data: questions }, { data: options }, { data: savedResponses }] =
    await Promise.all([
      supabase.from("tests").select("title").eq("id", att.test_id).maybeSingle(),
      supabase.from("questions").select("*").in("id", att.question_order),
      // Only fetches option_label/option_text — answer keys remain strictly server-side
      supabase
        .from("question_options")
        .select("id, question_id, option_label, option_text, sort_order")
        .in("question_id", att.question_order)
        .order("sort_order"),
      supabase
        .from("test_responses")
        .select("question_id, selected_option_id, text_response, marked_for_review")
        .eq("attempt_id", att.id),
    ]);

  const qMap = new Map(((questions ?? []) as Question[]).map((q) => [q.id, q]));
  const optMap = new Map<string, QuestionOption[]>();
  for (const o of (options ?? []) as QuestionOption[]) {
    const arr = optMap.get(o.question_id) ?? [];
    arr.push(o);
    optMap.set(o.question_id, arr);
  }

  const orderedQuestions: TestSessionQuestion[] = att.question_order
    .map((qid) => qMap.get(qid))
    .filter((q): q is Question => Boolean(q))
    .map((q) => ({ ...q, options: optMap.get(q.id) ?? [] }));

  const initialResponses: Record<
    string,
    { selected_option_id: string | null; text_response: string | null; marked_for_review: boolean }
  > = {};
  for (const r of savedResponses ?? []) {
    initialResponses[r.question_id] = {
      selected_option_id: r.selected_option_id,
      text_response: r.text_response,
      marked_for_review: r.marked_for_review,
    };
  }

  return (
    <TestRunnerClient
      attemptId={att.id}
      testTitle={test?.title ?? "Knowledge Assessment"}
      expiresAt={att.expires_at}
      questions={orderedQuestions}
      initialResponses={initialResponses}
    />
  );
}

export default async function TestAttemptPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading assessment...</div>}>
      <TestAttemptLoader attemptId={attemptId} />
    </Suspense>
  );
}
