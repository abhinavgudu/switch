import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, AlertCircle, Code2, ExternalLink, Target, Wrench } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { Badge, difficultyBadgeVariant } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TopicDetailInteractive } from "@/components/roadmap/topic-detail-interactive";
import { formatMinutes, safeUrl } from "@/lib/utils";
import type { LearningResource, Subtopic, Topic, UserTopicProgress } from "@/types/database";

async function TopicDetailContent({ topicId }: { topicId: string }) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: topic }, { data: subtopics }, { data: resources }, { data: progress }, { data: subProg }, { data: questions }] =
    await Promise.all([
      supabase.from("topics").select("*").eq("id", topicId).maybeSingle(),
      supabase.from("subtopics").select("*").eq("topic_id", topicId).order("sort_order"),
      supabase.from("learning_resources").select("*").eq("topic_id", topicId).order("sort_order"),
      supabase
        .from("user_topic_progress")
        .select("*")
        .eq("user_id", user.id)
        .eq("topic_id", topicId)
        .maybeSingle(),
      supabase
        .from("user_subtopic_progress")
        .select("subtopic_id")
        .eq("user_id", user.id)
        .eq("is_completed", true),
      supabase
        .from("questions")
        .select("id, title, difficulty, question_type")
        .eq("topic_id", topicId)
        .limit(10),
    ]);

  if (!topic) notFound();
  const t = topic as Topic;
  const p = progress as UserTopicProgress | null;
  const subs = (subtopics ?? []) as Subtopic[];
  const subSet = new Set(subs.map((s) => s.id));
  const completedSubIds = (subProg ?? [])
    .map((x) => x.subtopic_id)
    .filter((id) => subSet.has(id));

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="min-w-0">
        <Link
          href="/roadmap"
          className="mb-3 inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-indigo-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Roadmap
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={difficultyBadgeVariant(t.difficulty)}>{t.difficulty}</Badge>
          <Badge variant="secondary">{formatMinutes(t.estimated_minutes)}</Badge>
          <Badge variant="sky">Priority: {t.priority}</Badge>
          <Badge variant="violet">Content: {t.content_status}</Badge>
        </div>
        <h1 className="mt-2 break-words text-xl font-bold tracking-tight text-[var(--fg)] sm:text-2xl">
          {t.title}
        </h1>
        <p className="mt-1.5 break-words text-sm leading-relaxed text-[var(--fg-muted)]">
          {t.overview}
        </p>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <TopicDetailInteractive
            topicId={t.id}
            topicTitle={t.title}
            subtopics={subs}
            initialCompletedSubtopicIds={completedSubIds}
            initialStatus={p?.status ?? "not_started"}
            initialMasteryScore={Number(p?.mastery_score ?? 0)}
            initialConfidence={p?.confidence_rating ?? null}
            initialRevisionNotes={p?.revision_notes ?? ""}
          />

          {t.detailed_explanation && (
            <Card>
              <CardHeader>
                <CardTitle>Core Explanation</CardTitle>
              </CardHeader>
              <CardContent className="break-words text-sm leading-relaxed text-[var(--fg-muted)]">
                {t.detailed_explanation}
              </CardContent>
            </Card>
          )}

          {t.code_example && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code2 className="h-4 w-4 shrink-0 text-indigo-400" />
                  Code Example ({t.code_language || "code"})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="max-w-full overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-xs text-slate-200 sm:p-4">
                  <code>{t.code_example}</code>
                </pre>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-6">
          {t.learning_objectives.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Target className="h-4 w-4 text-indigo-400" /> Learning Objectives
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1.5 pl-4 text-xs text-[var(--fg-muted)]">
                  {t.learning_objectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {t.practical_exercises.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Wrench className="h-4 w-4 text-emerald-400" /> Practical Exercises
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1.5 pl-4 text-xs text-[var(--fg-muted)]">
                  {t.practical_exercises.map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {t.common_mistakes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <AlertCircle className="h-4 w-4 text-amber-400" /> Common Mistakes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1.5 pl-4 text-xs text-[var(--fg-muted)]">
                  {t.common_mistakes.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {(questions ?? []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Related Interview Questions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(questions ?? []).map((q) => (
                  <Link
                    key={q.id}
                    href={`/questions/${q.id}`}
                    className="block rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--fg)] hover:border-indigo-500/40"
                  >
                    {q.title}
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          {((resources ?? []) as LearningResource[]).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Official Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {((resources ?? []) as LearningResource[]).map((r) => {
                  const href = safeUrl(r.url);
                  if (!href) return null;
                  return (
                    <a
                      key={r.id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-indigo-300 hover:border-indigo-500/40"
                    >
                      <span className="truncate">{r.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export default async function TopicDetailPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const { topicId } = await params;
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading topic...</div>}>
      <TopicDetailContent topicId={topicId} />
    </Suspense>
  );
}
