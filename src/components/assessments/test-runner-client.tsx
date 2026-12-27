"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Clock, Flag, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { saveTestResponseAction, submitTestAttemptAction } from "@/features/tests/actions";
import { formatSeconds } from "@/lib/utils";
import type { Question, QuestionOption } from "@/types/database";

export interface TestSessionQuestion extends Question {
  options: QuestionOption[];
}

export function TestRunnerClient({
  attemptId,
  testTitle,
  expiresAt,
  questions,
  initialResponses,
}: {
  attemptId: string;
  testTitle: string;
  expiresAt: string;
  questions: TestSessionQuestion[];
  initialResponses: Record<
    string,
    { selected_option_id: string | null; text_response: string | null; marked_for_review: boolean }
  >;
}) {
  const router = useRouter();
  const [index, setIndex] = React.useState(0);
  const [responses, setResponses] = React.useState(initialResponses);
  const [submitting, setSubmitting] = React.useState(false);
  const [secondsLeft, setSecondsLeft] = React.useState(() =>
    Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))
  );
  const autoSubmittedRef = React.useRef(false);

  const submitTest = React.useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    const res = await submitTestAttemptAction(attemptId);
    if (res.error) {
      toast.error(res.error);
      setSubmitting(false);
      return;
    }
    toast.success("Test submitted & scored on server!");
    router.replace(`/tests/${attemptId}/results`);
  }, [attemptId, router, submitting]);

  React.useEffect(() => {
    const id = setInterval(() => {
      const left = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void submitTest();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAt, submitTest]);

  const current = questions[index];
  const currentResp = current ? responses[current.id] : undefined;

  const updateLocalAndSave = async (
    questionId: string,
    patch: Partial<{ selected_option_id: string | null; text_response: string | null; marked_for_review: boolean }>
  ) => {
    const prev = responses[questionId] ?? {
      selected_option_id: null,
      text_response: null,
      marked_for_review: false,
    };
    const next = { ...prev, ...patch };
    setResponses((r) => ({ ...r, [questionId]: next }));

    const res = await saveTestResponseAction({
      attemptId,
      questionId,
      selectedOptionId: next.selected_option_id,
      textResponse: next.text_response,
      markedForReview: next.marked_for_review,
    });
    if (res.error) {
      toast.error(res.error);
    }
  };

  if (!current) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 py-3.5">
        <div>
          <h1 className="text-base font-bold text-[var(--fg)]">{testTitle}</h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Question {index + 1} of {questions.length} · Refresh-safe saved answers
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold ${
              secondsLeft < 60
                ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                : "border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
            }`}
          >
            <Clock className="h-4 w-4" />
            {formatSeconds(secondsLeft)}
          </div>
          <Button variant="success" onClick={submitTest} disabled={submitting}>
            <Send className="h-4 w-4" />
            {submitting ? "Scoring..." : "Submit Test"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Q{index + 1}</Badge>
              <Badge variant="secondary">{current.difficulty}</Badge>
              {currentResp?.marked_for_review && (
                <Badge variant="warning">Marked for review</Badge>
              )}
            </div>
            <CardTitle className="mt-2 text-lg leading-snug">{current.title}</CardTitle>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">{current.description}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {current.code_example && (
              <pre className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 font-mono text-xs text-slate-200">
                <code>{current.code_example}</code>
              </pre>
            )}

            {current.options.length > 0 ? (
              <div className="space-y-2.5">
                {current.options.map((opt) => {
                  const selected = currentResp?.selected_option_id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateLocalAndSave(current.id, { selected_option_id: opt.id })
                      }
                      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition-colors cursor-pointer ${
                        selected
                          ? "border-indigo-500 bg-indigo-600/20 text-[var(--fg)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-indigo-500/40"
                      }`}
                    >
                      <span className="font-mono font-bold text-indigo-300">
                        {opt.option_label}.
                      </span>
                      <span>{opt.option_text}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <Textarea
                value={currentResp?.text_response ?? ""}
                onChange={(e) =>
                  setResponses((r) => ({
                    ...r,
                    [current.id]: {
                      selected_option_id: null,
                      text_response: e.target.value,
                      marked_for_review: r[current.id]?.marked_for_review ?? false,
                    },
                  }))
                }
                onBlur={(e) =>
                  updateLocalAndSave(current.id, { text_response: e.target.value })
                }
                placeholder="Type your answer..."
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  updateLocalAndSave(current.id, {
                    marked_for_review: !currentResp?.marked_for_review,
                  })
                }
              >
                <Flag className="h-3.5 w-3.5" />
                {currentResp?.marked_for_review ? "Unmark Review" : "Mark for Review"}
              </Button>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={index === 0}
                  onClick={() => setIndex((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <Button
                  size="sm"
                  disabled={index === questions.length - 1}
                  onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Question Navigator</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, i) => {
                const r = responses[q.id];
                const answered = Boolean(r?.selected_option_id || r?.text_response?.trim());
                const flagged = Boolean(r?.marked_for_review);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold cursor-pointer ${
                      i === index
                        ? "border-indigo-400 bg-indigo-600 text-white"
                        : flagged
                          ? "border-amber-500/50 bg-amber-500/20 text-amber-300"
                          : answered
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="space-y-1 text-[11px] text-[var(--fg-subtle)]">
              <div>Green: Answered</div>
              <div>Amber: Marked for review</div>
              <div>Grey: Unanswered</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
