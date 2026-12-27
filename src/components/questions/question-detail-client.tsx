"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronUp,
  Eye,
  EyeOff,
  History,
  Loader2,
  PencilLine,
  Plus,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CodeBlock } from "@/components/shared/code-block";
import { AiTutorCard } from "@/components/questions/ai-tutor-card";
import {
  revealQuestionSolutionAction,
  saveUserAnswerAction,
  toggleBookmarkAction,
} from "@/features/questions/actions";
import type { QuestionOption, QuestionSolution, UserAnswer } from "@/types/database";

interface AiEvaluation {
  score: number;
  verdict: string;
  summary: string;
  strengths: string[];
  missing_points: string[];
  edge_cases: string[];
  better_framing: string;
}

export function QuestionDetailClient({
  questionId,
  questionTitle,
  questionDescription,
  questionCode,
  codeLanguage,
  options,
  initialAnswer,
  initialBookmarked,
  answerHistory,
}: {
  questionId: string;
  questionTitle: string;
  questionDescription: string;
  questionCode?: string | null;
  codeLanguage?: string | null;
  options: QuestionOption[];
  initialAnswer: UserAnswer | null;
  initialBookmarked: boolean;
  answerHistory: Array<{
    id: string;
    answer_text: string;
    confidence_rating: number | null;
    saved_at: string;
  }>;
}) {
  const router = useRouter();
  const [answerText, setAnswerText] = React.useState(initialAnswer?.answer_text ?? "");
  const [explanation, setExplanation] = React.useState(initialAnswer?.personal_explanation ?? "");
  const [codeSnippet, setCodeSnippet] = React.useState(initialAnswer?.code_snippet ?? "");
  const [notes, setNotes] = React.useState(initialAnswer?.personal_notes ?? "");
  const [confidence, setConfidence] = React.useState<number>(initialAnswer?.confidence_rating ?? 3);
  const [needsRevision, setNeedsRevision] = React.useState(initialAnswer?.needs_revision ?? false);
  const [bookmarked, setBookmarked] = React.useState(initialBookmarked);
  const [saving, setSaving] = React.useState(false);
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [evaluating, setEvaluating] = React.useState(false);
  const [evaluation, setEvaluation] = React.useState<AiEvaluation | null>(null);

  const hasSavedContent = Boolean(
    answerText.trim() || codeSnippet.trim() || explanation.trim() || notes.trim()
  );

  const [solution, setSolution] = React.useState<QuestionSolution | null>(null);
  const [showSolution, setShowSolution] = React.useState(false);
  const [loadingSolution, setLoadingSolution] = React.useState(false);

  const handleSave = async (isDraft: boolean) => {
    setSaving(true);
    const res = await saveUserAnswerAction(
      {
        question_id: questionId,
        answer_text: answerText,
        personal_explanation: explanation,
        code_snippet: codeSnippet,
        personal_notes: notes,
        confidence_rating: confidence,
        needs_revision: needsRevision,
        is_draft: isDraft,
        last_result: "self_reviewed",
      },
      questionTitle
    );
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(isDraft ? "Draft saved privately" : "Answer saved (previous version archived)");
    router.refresh();
  };

  const handleReveal = async () => {
    if (showSolution) {
      setShowSolution(false);
      return;
    }
    if (!solution) {
      setLoadingSolution(true);
      const res = await revealQuestionSolutionAction(questionId);
      setLoadingSolution(false);
      if (res.error || !res.solution) {
        toast.error(res.error ?? "No reference answer available");
        return;
      }
      setSolution(res.solution);
    }
    setShowSolution(true);
  };

  const handleBookmark = async () => {
    const res = await toggleBookmarkAction("question", questionId);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    setBookmarked(Boolean(res.bookmarked));
    toast.success(res.bookmarked ? "Bookmarked" : "Bookmark removed");
  };

  const handleReviewWithAi = async () => {
    if (!answerText.trim() && !codeSnippet.trim()) {
      toast.error("Write your answer or code snippet first to review with AI.");
      return;
    }
    setEvaluating(true);
    try {
      const res = await fetch("/api/questions/ai-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionTitle,
          questionDescription,
          questionCode,
          userAnswer: answerText,
          userCode: codeSnippet,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error || !data.evaluation) {
        toast.error(data.error || "Could not evaluate answer");
        return;
      }
      setEvaluation(data.evaluation as AiEvaluation);
      toast.success(`AI Score: ${data.evaluation.score}/10 (${data.evaluation.verdict})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reach AI evaluator");
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {options.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Answer Options</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {options.map((opt) => {
              const isCorrect =
                showSolution && solution?.correct_option_ids.includes(opt.id);
              return (
                <div
                  key={opt.id}
                  className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${
                    isCorrect
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                  }`}
                >
                  <span className="font-mono font-semibold text-indigo-300">{opt.option_label}.</span>
                  <span>{opt.option_text}</span>
                  {isCorrect && <Badge variant="success" className="ml-auto">Correct</Badge>}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Personal Answer Editor (collapsed behind toggle button by default) */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-base">
              Your Personal Answer
              {hasSavedContent && (
                <Badge variant="success" className="text-[10px]">
                  Saved
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              {editorOpen
                ? "Private to your account (RLS-protected). Updating archives your previous version."
                : hasSavedContent
                  ? "Click Edit Answer to view or update your saved answer, code, and notes."
                  : "Want to practice in your own words? Click Add Your Answer to open the editor."}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleBookmark}>
              <Bookmark
                className={`h-4 w-4 ${bookmarked ? "fill-indigo-400 text-indigo-400" : ""}`}
              />
              {bookmarked ? "Saved" : "Bookmark"}
            </Button>
            <Button
              size="sm"
              variant={editorOpen ? "secondary" : "default"}
              onClick={() => setEditorOpen((prev) => !prev)}
            >
              {editorOpen ? (
                <>
                  <ChevronUp className="h-4 w-4" /> Hide Editor
                </>
              ) : hasSavedContent ? (
                <>
                  <PencilLine className="h-4 w-4" /> Edit Answer
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" /> Add Your Answer
                </>
              )}
            </Button>
          </div>
        </CardHeader>

        {!editorOpen && hasSavedContent && (
          <CardContent className="pt-0 space-y-2.5">
            {answerText.trim() && (
              <p className="line-clamp-3 whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--fg-muted)]">
                {answerText}
              </p>
            )}
            {codeSnippet.trim() && (
              <CodeBlock
                code={codeSnippet}
                language={codeLanguage}
                title="Your Saved Code"
              />
            )}
          </CardContent>
        )}

        {editorOpen && (
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ua-text">Your Answer</Label>
              <Textarea
                id="ua-text"
                className="min-h-[120px]"
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Write how you would explain this clearly in an interview..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ua-code">Code Snippet (optional)</Label>
              <Textarea
                id="ua-code"
                className="font-mono text-xs min-h-[100px]"
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                placeholder="// Java / JavaScript / SQL / TypeScript snippet..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ua-exp">Key Takeaways / Personal Explanation</Label>
                <Textarea
                  id="ua-exp"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ua-notes">Personal Notes</Label>
                <Textarea
                  id="ua-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[var(--fg-muted)]">Confidence:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setConfidence(n)}
                    className={`h-8 w-8 rounded-lg border text-xs font-semibold cursor-pointer ${
                      confidence === n
                        ? "border-indigo-500 bg-indigo-600/25 text-indigo-300"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <label className="ml-2 flex items-center gap-1.5 text-xs text-[var(--fg-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needsRevision}
                    onChange={(e) => setNeedsRevision(e.target.checked)}
                    className="accent-indigo-500"
                  />
                  Mark for revision
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleReviewWithAi}
                  disabled={evaluating || (!answerText.trim() && !codeSnippet.trim())}
                  className="border-violet-500/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
                >
                  {evaluating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Reviewing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-violet-300" />
                      Review with AI
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={() => handleSave(true)} disabled={saving}>
                  Save Draft
                </Button>
                <Button onClick={() => handleSave(false)} disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Answer"}
                </Button>
              </div>
            </div>

            {evaluation && (
              <div className="mt-4 space-y-3 rounded-xl border border-violet-500/35 bg-violet-950/20 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-white">
                      {evaluation.score} / 10
                    </span>
                    <Badge
                      variant={
                        evaluation.score >= 8
                          ? "success"
                          : evaluation.score >= 6
                            ? "default"
                            : "warning"
                      }
                    >
                      {evaluation.verdict}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-violet-300">AI Interviewer Feedback</span>
                </div>
                <p className="leading-relaxed text-[var(--fg-muted)]">{evaluation.summary}</p>

                <div className="grid gap-3 md:grid-cols-2">
                  {evaluation.strengths?.length > 0 && (
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3">
                      <div className="mb-1 flex items-center gap-1.5 font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> What You Did Well
                      </div>
                      <ul className="list-disc space-y-1 pl-4 text-[var(--fg-muted)]">
                        {evaluation.strengths.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {evaluation.missing_points?.length > 0 && (
                    <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3">
                      <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5" /> Missing Points
                      </div>
                      <ul className="list-disc space-y-1 pl-4 text-[var(--fg-muted)]">
                        {evaluation.missing_points.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {evaluation.edge_cases?.length > 0 && (
                  <div className="rounded-lg border border-sky-500/25 bg-sky-500/5 p-3">
                    <div className="mb-1 font-semibold text-sky-300">
                      Edge Cases / Traps to Mention
                    </div>
                    <ul className="list-disc space-y-1 pl-4 text-[var(--fg-muted)]">
                      {evaluation.edge_cases.map((ec) => (
                        <li key={ec}>{ec}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {evaluation.better_framing && (
                  <div className="rounded-lg border border-indigo-500/25 bg-indigo-500/10 p-3">
                    <div className="mb-1 font-semibold text-indigo-300">
                      Stronger SE-II Framing
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed text-[var(--fg)]">
                      {evaluation.better_framing}
                    </p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Compare with Reference Answer */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Compare With Expected Answer</CardTitle>
            <CardDescription>
              Fetched on demand from the protected answer-key table.
            </CardDescription>
          </div>
          <Button variant="secondary" size="sm" onClick={handleReveal} disabled={loadingSolution}>
            {showSolution ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {loadingSolution ? "Loading..." : showSolution ? "Hide Answer" : "Reveal Answer"}
          </Button>
        </CardHeader>
        {showSolution && solution && (
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-emerald-400">
                Expected Answer
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg)]">
                {solution.expected_answer}
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-[var(--fg-muted)]">Detailed Explanation</div>
              <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)]">
                {solution.detailed_explanation}
              </p>
            </div>
            {solution.common_mistakes.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-amber-400">Common Mistakes</div>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-[var(--fg-muted)]">
                  {solution.common_mistakes.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* AI Tutor Deep Explanation */}
      <AiTutorCard
        questionTitle={questionTitle}
        questionDescription={questionDescription}
        questionCode={questionCode}
        codeLanguage={codeLanguage}
      />

      {/* Answer History */}
      {answerHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <History className="h-4 w-4 text-indigo-400" />
              Answer History ({answerHistory.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {answerHistory.map((h) => (
              <div
                key={h.id}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs"
              >
                <div className="flex justify-between text-[var(--fg-subtle)]">
                  <span>{new Date(h.saved_at).toLocaleString()}</span>
                  <span>Confidence: {h.confidence_rating ?? "—"}/5</span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-[var(--fg-muted)]">
                  {h.answer_text || "(empty)"}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
