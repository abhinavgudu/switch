import { Suspense } from "react";
import { redirect } from "next/navigation";
import { addDays, format } from "date-fns";
import { Info } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AnalyticsCharts } from "@/components/analytics/analytics-charts";
import {
  calculateReadinessScore,
  DEFAULT_READINESS_WEIGHTS,
} from "@/lib/services/readiness";
import { computeStudyStreak } from "@/lib/services/scheduling";
import { todayIsoDate } from "@/lib/utils";
import type { ReadinessWeights, TopicBreakdownItem } from "@/types/database";

async function AnalyticsContent() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const today = todayIsoDate();
  const last7 = Array.from({ length: 7 }, (_, i) =>
    format(addDays(new Date(`${today}T12:00:00Z`), i - 6), "yyyy-MM-dd")
  );

  const [
    { data: prefs },
    { data: topics },
    { data: topicProg },
    { data: problems },
    { data: codingAttempts },
    { data: questions },
    { data: answers },
    { data: testAttempts },
    { data: mocks },
    { data: revisions },
    { data: tasks7 },
    { data: completedTasks },
  ] = await Promise.all([
    supabase.from("study_preferences").select("readiness_weights").eq("user_id", user.id).maybeSingle(),
    supabase.from("topics").select("id, slug"),
    supabase.from("user_topic_progress").select("topic_id, status, mastery_score").eq("user_id", user.id),
    supabase.from("coding_problems").select("id, difficulty"),
    supabase.from("coding_attempts").select("problem_id, status").eq("user_id", user.id),
    supabase.from("questions").select("id"),
    supabase.from("user_answers").select("id").eq("user_id", user.id),
    supabase.from("test_attempts").select("accuracy_percent, topic_breakdown").eq("user_id", user.id).eq("status", "submitted"),
    supabase.from("mock_interviews").select("overall_score, status").eq("user_id", user.id).eq("status", "completed"),
    supabase.from("revision_queue").select("status, revision_count, next_revision_date").eq("user_id", user.id),
    supabase.from("study_tasks").select("scheduled_date, estimated_minutes, actual_minutes, status").eq("user_id", user.id).gte("scheduled_date", last7[0]).lte("scheduled_date", today),
    supabase.from("study_tasks").select("scheduled_date").eq("user_id", user.id).eq("status", "completed").limit(365),
  ]);

  const totalTopics = (topics ?? []).length;
  const masteredTopics = (topicProg ?? []).filter((p) => p.status === "mastered").length;
  const avgMastery =
    (topicProg ?? []).length > 0
      ? (topicProg ?? []).reduce((s, p) => s + Number(p.mastery_score ?? 0), 0) / Math.max(1, totalTopics)
      : null;

  const solvedProblemIds = new Set(
    (codingAttempts ?? []).filter((a) => a.status === "solved").map((a) => a.problem_id)
  );
  const dsaPct =
    (problems ?? []).length > 0 && solvedProblemIds.size > 0
      ? (solvedProblemIds.size / (problems ?? []).length) * 100
      : null;

  const totalQ = (questions ?? []).length;
  const answeredQ = (answers ?? []).length;
  const qPct = totalQ > 0 && answeredQ > 0 ? Math.min(100, (answeredQ / totalQ) * 100) : null;

  const sdTopicIds = new Set(
    (topics ?? []).filter((t) => t.slug.includes("hld-") || t.slug.includes("solid-")).map((t) => t.id)
  );
  const sdProg = (topicProg ?? []).filter((p) => sdTopicIds.has(p.topic_id));
  const sdPct =
    sdProg.length > 0
      ? sdProg.reduce((s, p) => s + Number(p.mastery_score ?? 0), 0) / Math.max(1, sdTopicIds.size)
      : null;

  const scoredMocks = (mocks ?? []).filter((m) => m.overall_score !== null);
  const mockPct =
    scoredMocks.length > 0
      ? (scoredMocks.reduce((s, m) => s + Number(m.overall_score), 0) / scoredMocks.length) * 10
      : null;

  const revList = revisions ?? [];
  const overdueRev = revList.filter((r) => r.status === "pending" && r.next_revision_date < today).length;
  const revPct =
    revList.length > 0
      ? Math.max(0, Math.round(((revList.length - overdueRev) / revList.length) * 100))
      : null;

  const weights = (prefs?.readiness_weights as ReadinessWeights) ?? DEFAULT_READINESS_WEIGHTS;
  const readiness = calculateReadinessScore(
    {
      syllabusPercent: avgMastery,
      dsaPercent: dsaPct,
      questionsPercent: qPct,
      systemDesignPercent: sdPct,
      mocksPercent: mockPct,
      revisionPercent: revPct,
    },
    weights
  );

  // Weekly hours chart
  const weeklyHours = last7.map((d) => {
    const dayRows = (tasks7 ?? []).filter((t) => t.scheduled_date === d);
    const planned = dayRows.reduce((s, t) => s + (t.estimated_minutes ?? 0), 0) / 60;
    const actual =
      dayRows.reduce(
        (s, t) => s + (t.actual_minutes || (t.status === "completed" ? t.estimated_minutes : 0)),
        0
      ) / 60;
    return {
      day: format(new Date(`${d}T12:00:00Z`), "EEE"),
      planned: Math.round(planned * 10) / 10,
      actual: Math.round(actual * 10) / 10,
    };
  });

  // DSA difficulty pie
  const diffCounts = { easy: 0, medium: 0, hard: 0 };
  for (const p of problems ?? []) {
    if (solvedProblemIds.has(p.id)) {
      if (p.difficulty === "easy") diffCounts.easy += 1;
      else if (p.difficulty === "hard") diffCounts.hard += 1;
      else diffCounts.medium += 1;
    }
  }
  const dsaByDifficulty = [
    { name: "Easy", value: diffCounts.easy, color: "#10b981" },
    { name: "Medium", value: diffCounts.medium, color: "#f59e0b" },
    { name: "Hard", value: diffCounts.hard, color: "#ef4444" },
  ];

  // Tech accuracy from submitted tests
  const techBuckets = new Map<string, { sum: number; count: number }>();
  for (const attempt of testAttempts ?? []) {
    for (const tb of (attempt.topic_breakdown ?? []) as TopicBreakdownItem[]) {
      if (!tb.technology_name) continue;
      const prev = techBuckets.get(tb.technology_name) ?? { sum: 0, count: 0 };
      techBuckets.set(tb.technology_name, {
        sum: prev.sum + Number(tb.accuracy ?? 0),
        count: prev.count + 1,
      });
    }
  }
  const techAccuracy = Array.from(techBuckets.entries()).map(([tech, v]) => ({
    tech,
    accuracy: Math.round(v.sum / v.count),
  }));

  const streak = computeStudyStreak(
    (completedTasks ?? []).map((t) => t.scheduled_date),
    today
  );
  const prepDays = new Set((completedTasks ?? []).map((t) => t.scheduled_date)).size;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics & Interview Readiness"
        description="100% derived from your logged tasks, tests, DSA attempts, mocks, and revision history."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-indigo-500/40 bg-indigo-500/5">
          <CardContent className="p-5">
            <div className="text-xs text-indigo-300">Readiness Score</div>
            <div className="mt-1 text-3xl font-bold text-[var(--fg)]">
              {readiness.overallScore} / 100
            </div>
            <div className="mt-1 text-[11px] text-[var(--fg-subtle)]">
              Data completeness: {readiness.dataCompletenessPercent}%
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-[var(--fg-subtle)]">Study Streak</div>
            <div className="mt-1 text-3xl font-bold text-emerald-400">{streak}d</div>
            <div className="mt-1 text-[11px] text-[var(--fg-subtle)]">{prepDays} active days logged</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-[var(--fg-subtle)]">Topics Mastered</div>
            <div className="mt-1 text-3xl font-bold text-[var(--fg)]">
              {masteredTopics}/{totalTopics}
            </div>
            <div className="mt-1 text-[11px] text-[var(--fg-subtle)]">Requires test ≥80% + conf ≥4</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-[var(--fg-subtle)]">Tests Completed</div>
            <div className="mt-1 text-3xl font-bold text-violet-400">
              {(testAttempts ?? []).length}
            </div>
            <div className="mt-1 text-[11px] text-[var(--fg-subtle)]">
              {scoredMocks.length} scored mock interviews
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transparent Readiness Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Transparent Readiness Formula</CardTitle>
          <CardDescription>
            Missing dimensions contribute 0 — scores are never artificially inflated. Customize weights in Settings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {readiness.breakdown.map((b) => (
              <div
                key={b.key}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--fg)]">{b.label}</span>
                  <Badge variant="secondary">Weight {b.weight}%</Badge>
                </div>
                <Progress value={b.score ?? 0} />
                <div className="flex justify-between text-[11px] text-[var(--fg-subtle)]">
                  <span>{b.score === null ? "No data yet" : `${b.score}%`}</span>
                  <span>+{b.contribution} pts</span>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-3 text-xs text-[var(--fg-muted)]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
            <span>{readiness.disclaimer}</span>
          </div>
        </CardContent>
      </Card>

      <AnalyticsCharts
        weeklyHours={weeklyHours}
        dsaByDifficulty={dsaByDifficulty}
        techAccuracy={techAccuracy}
      />
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading analytics...</div>}>
      <AnalyticsContent />
    </Suspense>
  );
}
