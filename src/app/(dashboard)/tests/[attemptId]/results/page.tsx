import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatSeconds } from "@/lib/utils";
import type { Question, QuestionOption, QuestionSolution, TestAttempt } from "@/types/database";

async function TestResultsLoader({ attemptId }: { attemptId: string }) {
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
  if (att.status === "in_progress") {
    redirect(`/tests/${attemptId}`);
  }

  const [{ data: test }, { data: questions }, { data: options }, { data: responses }, { data: solutions }] =
    await Promise.all([
      supabase.from("tests").select("title").eq("id", att.test_id).maybeSingle(),
      supabase.from("questions").select("*").in("id", att.question_order),
      supabase.from("question_options").select("*").in("question_id", att.question_order),
      supabase.from("test_responses").select("*").eq("attempt_id", att.id),
      supabase.rpc("get_attempt_solutions", { p_attempt_id: att.id }),
    ]);

  const qMap = new Map(((questions ?? []) as Question[]).map((q) => [q.id, q]));
  const respMap = new Map((responses ?? []).map((r) => [r.question_id, r]));
  const solMap = new Map(
    ((solutions ?? []) as QuestionSolution[]).map((s) => [s.question_id, s])
  );
  const optMap = new Map(((options ?? []) as QuestionOption[]).map((o) => [o.id, o]));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/tests"
          className="mb-2 inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-indigo-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Knowledge Tests
        </Link>
        <PageHeader
          title={`Results: ${test?.title ?? "Assessment"}`}
          description="Scored authoritatively on the server. Incorrect topics have been added to your Revision Center."
          actions={
            <Button variant="outline" asChild>
              <Link href="/revision">Open Revision Queue</Link>
            </Button>
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[var(--fg-subtle)]">Score</div>
            <div className="mt-1 text-2xl font-bold text-[var(--fg)]">
              {att.score}/{att.max_score}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[var(--fg-subtle)]">Accuracy</div>
            <div className="mt-1 text-2xl font-bold text-indigo-400">
              {att.accuracy_percent}%
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[var(--fg-subtle)]">Correct</div>
            <div className="mt-1 text-2xl font-bold text-emerald-400">{att.correct_count}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[var(--fg-subtle)]">Incorrect</div>
            <div className="mt-1 text-2xl font-bold text-rose-400">{att.incorrect_count}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[var(--fg-subtle)]">Time Taken</div>
            <div className="mt-1 text-2xl font-bold text-[var(--fg)]">
              {formatSeconds(att.time_taken_seconds)}
            </div>
          </CardContent>
        </Card>
      </div>

      {att.topic_breakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Topic-Wise Breakdown</CardTitle>
            <CardDescription>Topics below 60% are prioritized in your Revision Center.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {att.topic_breakdown.map((tb) => (
              <div key={`${tb.topic_id}-${tb.technology_name}`} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[var(--fg)]">
                    {tb.topic_title} <span className="text-[var(--fg-subtle)]">({tb.technology_name})</span>
                  </span>
                  <span className="text-[var(--fg-muted)]">
                    {tb.correct}/{tb.total} ({tb.accuracy}%)
                  </span>
                </div>
                <Progress value={tb.accuracy} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--fg)]">Detailed Review</h2>
        {att.question_order.map((qid, i) => {
          const q = qMap.get(qid);
          const resp = respMap.get(qid);
          const sol = solMap.get(qid);
          if (!q) return null;
          const selectedOpt = resp?.selected_option_id ? optMap.get(resp.selected_option_id) : null;
          const correct = resp?.is_correct === true;
          const incorrect = resp?.is_correct === false;

          return (
            <Card
              key={qid}
              className={
                correct
                  ? "border-emerald-500/30"
                  : incorrect
                    ? "border-rose-500/30"
                    : "border-[var(--border)]"
              }
            >
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>Q{i + 1}</Badge>
                  {correct ? (
                    <Badge variant="success">
                      <CheckCircle2 className="h-3 w-3" /> Correct
                    </Badge>
                  ) : incorrect ? (
                    <Badge variant="danger">
                      <XCircle className="h-3 w-3" /> Incorrect
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Unattempted</Badge>
                  )}
                  <Badge variant="secondary">{q.difficulty}</Badge>
                </div>
                <CardTitle className="mt-1 text-base">{q.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div>
                  <span className="text-[var(--fg-subtle)]">Your answer: </span>
                  <span className="font-medium text-[var(--fg)]">
                    {selectedOpt
                      ? `${selectedOpt.option_label}. ${selectedOpt.option_text}`
                      : resp?.text_response || "Not answered"}
                  </span>
                </div>
                {sol && (
                  <>
                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-emerald-200">
                      <strong>Expected:</strong> {sol.expected_answer}
                    </div>
                    <p className="leading-relaxed text-[var(--fg-muted)]">
                      {sol.detailed_explanation}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default async function TestResultsPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading results...</div>}>
      <TestResultsLoader attemptId={attemptId} />
    </Suspense>
  );
}
