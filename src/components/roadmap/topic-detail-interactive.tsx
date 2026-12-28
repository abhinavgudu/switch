"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Circle, Repeat, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  queueTopicForRevisionAction,
  toggleSubtopicAction,
  updateTopicConfidenceAction,
} from "@/features/roadmap/actions";
import type { Subtopic, TopicStatus } from "@/types/database";

export function TopicDetailInteractive({
  topicId,
  topicTitle,
  subtopics,
  initialCompletedSubtopicIds,
  initialStatus,
  initialMasteryScore,
  initialConfidence,
  initialRevisionNotes,
}: {
  topicId: string;
  topicTitle: string;
  subtopics: Subtopic[];
  initialCompletedSubtopicIds: string[];
  initialStatus: TopicStatus;
  initialMasteryScore: number;
  initialConfidence: number | null;
  initialRevisionNotes: string;
}) {
  const router = useRouter();
  const [completed, setCompleted] = React.useState<Set<string>>(
    () => new Set(initialCompletedSubtopicIds)
  );
  const [status, setStatus] = React.useState<TopicStatus>(initialStatus);
  const [masteryScore, setMasteryScore] = React.useState(initialMasteryScore);
  const [confidence, setConfidence] = React.useState<number>(initialConfidence ?? 0);
  const [notes, setNotes] = React.useState(initialRevisionNotes);
  const [saving, setSaving] = React.useState(false);

  const toggleSubtopic = async (subId: string) => {
    const nextVal = !completed.has(subId);
    const updated = new Set(completed);
    if (nextVal) updated.add(subId);
    else updated.delete(subId);
    setCompleted(updated);

    const res = await toggleSubtopicAction(subId, topicId, nextVal);
    if (res.error) {
      toast.error(res.error);
      setCompleted(completed);
      return;
    }
    if (res.mastery) {
      setStatus(res.mastery.status);
      setMasteryScore(res.mastery.score);
    }
    router.refresh();
  };

  const saveAssessment = async () => {
    if (confidence < 1) {
      toast.error("Select a confidence rating (1–5)");
      return;
    }
    setSaving(true);
    const res = await updateTopicConfidenceAction({
      topicId,
      topicTitle,
      confidence,
      revisionNotes: notes,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    if (res.mastery) {
      setStatus(res.mastery.status);
      setMasteryScore(res.mastery.score);
      toast.success(
        confidence <= 2
          ? "Saved & queued for revision due to low confidence!"
          : `Saved! Mastery: ${res.mastery.score}% (${res.mastery.status.replace("_", " ")})`
      );
    }
    router.refresh();
  };

  const queueRevision = async () => {
    const res = await queueTopicForRevisionAction(topicId, topicTitle);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Added to Revision Center");
  };

  const subPct =
    subtopics.length > 0 ? Math.round((completed.size / subtopics.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusBadgeVariant(status)}>{status.replace("_", " ")}</Badge>
              <span className="text-xs text-[var(--fg-muted)]">
                Mastery Score: <strong className="text-[var(--fg)]">{masteryScore}%</strong>
              </span>
            </div>
            <Progress value={masteryScore} />
            <p className="text-[11px] text-[var(--fg-subtle)]">
              Mastery combines checklist completion (40%), confidence (25%), and test accuracy (35%). Clicking checkboxes alone never marks a topic as Mastered.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={queueRevision} className="w-full shrink-0 sm:w-auto">
            <Repeat className="h-4 w-4" /> Queue Revision
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Subtopic Checklist</CardTitle>
          <CardDescription>
            {completed.size} of {subtopics.length} completed ({subPct}%)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {subtopics.map((st) => {
              const done = completed.has(st.id);
              return (
                <li key={st.id}>
                  <button
                    type="button"
                    onClick={() => toggleSubtopic(st.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                      done
                        ? "border-emerald-500/30 bg-emerald-500/10 text-[var(--fg)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-indigo-500/40 hover:text-[var(--fg)]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-[var(--fg-subtle)] shrink-0" />
                      )}
                      <span className={`break-words ${done ? "line-through opacity-85" : ""}`}>{st.title}</span>
                    </span>
                    <span className="text-xs text-[var(--fg-subtle)] shrink-0">
                      {st.estimated_minutes}m
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Self-Assessment &amp; Revision Notes</CardTitle>
          <CardDescription>
            Ratings of 1–2 automatically schedule this topic for spaced-repetition review tomorrow.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-medium text-[var(--fg-muted)]">Confidence Level</div>
            <div className="flex flex-wrap gap-2">
              {[
                { v: 1, label: "1 · Lost" },
                { v: 2, label: "2 · Weak" },
                { v: 3, label: "3 · Okay" },
                { v: 4, label: "4 · Strong" },
                { v: 5, label: "5 · Interview Ready" },
              ].map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setConfidence(opt.v)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    confidence === opt.v
                      ? "border-indigo-500 bg-indigo-600/20 text-indigo-300"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:bg-[var(--card-hover)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write your own summary, edge cases, or interview talking points..."
          />

          <Button onClick={saveAssessment} disabled={saving} className="w-full sm:w-auto">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Confidence & Notes"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
