import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { addDays, format, startOfWeek } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  HelpCircle,
  NotebookPen,
  Repeat,
  Timer,
} from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, difficultyBadgeVariant, statusBadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/shared/empty-state";
import { computePreparationWeek, computeStudyStreak } from "@/lib/services/scheduling";
import { formatMinutes, getGreeting, todayIsoDate } from "@/lib/utils";
import type { RevisionItem, RoadmapPhase, StudyTask } from "@/types/database";

async function DashboardContent() {
  await io();
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const today = todayIsoDate();
  const tomorrow = format(addDays(new Date(`${today}T12:00:00`), 1), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(new Date(`${today}T12:00:00`), { weekStartsOn: 1 }), "yyyy-MM-dd");

  const [
    { data: profile },
    { data: phases },
    { data: subjects },
    { data: topics },
    { data: topicProgress },
    { data: todayTasks },
    { data: tomorrowTasks },
    { data: weekTasks },
    { data: completedHistory },
    { data: dsaAttempts },
    { data: userAnswers },
    { data: revisions },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("roadmap_phases").select("*").order("phase_number"),
    supabase.from("subjects").select("id, phase_id"),
    supabase.from("topics").select("id, subject_id, title"),
    supabase.from("user_topic_progress").select("topic_id, status, confidence_rating, mastery_score").eq("user_id", user.id),
    supabase.from("study_tasks").select("*").eq("user_id", user.id).eq("scheduled_date", today).order("start_time", { nullsFirst: false }),
    supabase.from("study_tasks").select("*").eq("user_id", user.id).eq("scheduled_date", tomorrow).order("start_time", { nullsFirst: false }),
    supabase.from("study_tasks").select("estimated_minutes, actual_minutes, status").eq("user_id", user.id).gte("scheduled_date", weekStart).lte("scheduled_date", today),
    supabase.from("study_tasks").select("scheduled_date").eq("user_id", user.id).eq("status", "completed").limit(200),
    supabase.from("coding_attempts").select("problem_id, status").eq("user_id", user.id),
    supabase.from("user_answers").select("id, question_id, last_result, needs_revision").eq("user_id", user.id),
    supabase.from("revision_queue").select("*").eq("user_id", user.id).eq("status", "pending").order("next_revision_date").limit(6),
  ]);

  const prepWeek = computePreparationWeek(profile?.prep_start_date, today);
  const currentPhase =
    ((phases ?? []) as RoadmapPhase[]).find(
      (p) => prepWeek >= p.start_week && prepWeek <= p.end_week
    ) ?? (phases?.[0] as RoadmapPhase | undefined);

  const tTasks = (todayTasks ?? []) as StudyTask[];
  const tmTasks = (tomorrowTasks ?? []) as StudyTask[];
  const plannedToday = tTasks.reduce((s, t) => s + t.estimated_minutes, 0);
  const completedToday = tTasks
    .filter((t) => t.status === "completed")
    .reduce((s, t) => s + t.estimated_minutes, 0);
  const remainingToday = Math.max(0, plannedToday - completedToday);
  const todayPct = plannedToday > 0 ? Math.round((completedToday / plannedToday) * 100) : 0;

  const weekPlannedMins = (weekTasks ?? []).reduce((s, t) => s + (t.estimated_minutes ?? 0), 0);
  const weekCompletedMins = (weekTasks ?? []).reduce(
    (s, t) => s + (t.actual_minutes || (t.status === "completed" ? t.estimated_minutes : 0)),
    0
  );

  const solvedDsaSet = new Set(
    (dsaAttempts ?? []).filter((a) => a.status === "solved").map((a) => a.problem_id)
  );
  const completedTopicsSet = new Set(
    (topicProgress ?? [])
      .filter((p) => p.status === "learned" || p.status === "mastered")
      .map((p) => p.topic_id)
  );
  const streak = computeStudyStreak(
    (completedHistory ?? []).map((h) => h.scheduled_date),
    today
  );

  // Roadmap phase progress derived from real DB rows
  const subjectPhase = new Map((subjects ?? []).map((s) => [s.id, s.phase_id]));
  const phaseProgress = ((phases ?? []) as RoadmapPhase[]).map((phase) => {
    const pTopics = (topics ?? []).filter((t) => subjectPhase.get(t.subject_id) === phase.id);
    const done = pTopics.filter((t) => completedTopicsSet.has(t.id)).length;
    const pct = pTopics.length > 0 ? Math.round((done / pTopics.length) * 100) : 0;
    return { phase, done, total: pTopics.length, pct };
  });

  // Weak topics derived from low confidence / needs_revision status
  const topicTitleMap = new Map((topics ?? []).map((t) => [t.id, t.title]));
  const weakTopics = (topicProgress ?? []).filter(
    (p) => p.status === "needs_revision" || (p.confidence_rating !== null && p.confidence_rating <= 2)
  );

  const dueRevisions = (revisions ?? []) as RevisionItem[];
  const displayName = profile?.full_name || user.user_metadata?.full_name || "Engineer";

  return (
    <div className="space-y-6">
      {/* A. Welcome Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-gradient-to-br from-indigo-950/50 via-[var(--card)] to-[var(--card)] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-indigo-300">
            <Badge>Week {prepWeek} of 12</Badge>
            {currentPhase && (
              <Badge variant="violet">
                Phase {currentPhase.phase_number}: {currentPhase.title}
              </Badge>
            )}
            {streak > 0 && <Badge variant="success">{streak}-day streak</Badge>}
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
            {getGreeting()}, {displayName}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            {profile?.career_objective ||
              "Target: Software Engineer II / Full Stack Software Engineer"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Button asChild>
            <Link href="/planner">
              <Timer className="h-4 w-4" /> Open Daily Planner
            </Link>
          </Button>
          {!profile?.onboarding_completed && (
            <Button variant="outline" asChild>
              <Link href="/onboarding">Complete Setup</Link>
            </Button>
          )}
        </div>
      </div>

      {/* D. Weekly Progress Snapshot (100% live DB metrics) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-[var(--fg-muted)]">Weekly Study Time</div>
            <div className="mt-1.5 text-2xl font-bold text-[var(--fg)]">
              {formatMinutes(weekCompletedMins)}
            </div>
            <p className="mt-1 text-xs text-[var(--fg-subtle)]">
              of {formatMinutes(weekPlannedMins)} planned this week
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-[var(--fg-muted)]">DSA Problems Solved</div>
            <div className="mt-1.5 text-2xl font-bold text-emerald-400">{solvedDsaSet.size}</div>
            <p className="mt-1 text-xs text-[var(--fg-subtle)]">
              <Link href="/dsa" className="hover:text-indigo-400 underline-offset-2 hover:underline">
                Open problem tracker →
              </Link>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-[var(--fg-muted)]">Questions Practiced</div>
            <div className="mt-1.5 text-2xl font-bold text-indigo-400">
              {(userAnswers ?? []).length}
            </div>
            <p className="mt-1 text-xs text-[var(--fg-subtle)]">
              {completedTopicsSet.size} of {(topics ?? []).length} topics learned
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-[var(--fg-muted)]">Revisions Pending</div>
            <div className="mt-1.5 text-2xl font-bold text-amber-400">{dueRevisions.length}</div>
            <p className="mt-1 text-xs text-[var(--fg-subtle)]">
              <Link href="/revision" className="hover:text-indigo-400 hover:underline">
                Open Revision Center →
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* B. Today's Study Plan */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Today&apos;s Study Plan</CardTitle>
              <CardDescription>{format(new Date(`${today}T12:00:00`), "EEEE, MMM d, yyyy")}</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/planner">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-[var(--surface)] p-3.5 border border-[var(--border-subtle)]">
              <div>
                <div className="text-[11px] text-[var(--fg-subtle)]">Planned</div>
                <div className="text-lg font-bold text-[var(--fg)]">{formatMinutes(plannedToday)}</div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--fg-subtle)]">Completed</div>
                <div className="text-lg font-bold text-emerald-400">{formatMinutes(completedToday)}</div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--fg-subtle)]">Remaining</div>
                <div className="text-lg font-bold text-indigo-300">{formatMinutes(remainingToday)}</div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs text-[var(--fg-muted)]">
                <span>Daily completion</span>
                <span>{todayPct}%</span>
              </div>
              <Progress value={todayPct} />
            </div>

            {tTasks.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" />}
                title="No tasks scheduled for today"
                description="Generate today's realistic study plan automatically from your roadmap and work schedule."
                action={
                  <Button asChild size="sm">
                    <Link href="/planner">Generate Today&apos;s Plan</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-2">
                {tTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-[var(--fg)]">
                          {task.title}
                        </span>
                        <Badge variant={statusBadgeVariant(task.status)}>
                          {task.status.replace("_", " ")}
                        </Badge>
                        <Badge variant={difficultyBadgeVariant(task.difficulty)}>
                          {task.difficulty}
                        </Badge>
                      </div>
                      <div className="mt-1 text-xs text-[var(--fg-subtle)]">
                        {task.start_time ? `${task.start_time.slice(0, 5)}–${task.end_time?.slice(0, 5) ?? ""} · ` : ""}
                        {formatMinutes(task.estimated_minutes)} · {task.task_type.toUpperCase()} · Priority: {task.priority}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {task.topic_id && (
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/roadmap/${task.topic_id}`}>Material</Link>
                        </Button>
                      )}
                      <Button variant="outline" size="sm" asChild>
                        <Link href="/planner">Act</Link>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* H. Quick Actions + C. Tomorrow Preview */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              {[
                { href: "/planner", label: "Focus Mode", icon: Timer },
                { href: "/tests", label: "Take Test", icon: ClipboardCheck },
                { href: "/dsa", label: "Practice DSA", icon: Code2 },
                { href: "/questions", label: "Question Bank", icon: HelpCircle },
                { href: "/notes", label: "Add Note", icon: NotebookPen },
                { href: "/revision", label: "Weak Topics", icon: Repeat },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-medium text-[var(--fg)] hover:border-indigo-500/40 hover:bg-[var(--card-hover)] transition-colors"
                  >
                    <Icon className="h-4 w-4 text-indigo-400 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Tomorrow&apos;s Preview</CardTitle>
                <CardDescription>{format(new Date(`${tomorrow}T12:00:00`), "EEE, MMM d")}</CardDescription>
              </div>
              <Link href={`/planner?date=${tomorrow}`} className="text-xs text-indigo-400 hover:underline">
                Edit
              </Link>
            </CardHeader>
            <CardContent>
              {tmTasks.length === 0 ? (
                <p className="text-xs text-[var(--fg-subtle)]">
                  Nothing planned for tomorrow yet.{" "}
                  <Link href={`/planner?date=${tomorrow}`} className="text-indigo-400 underline">
                    Plan tomorrow
                  </Link>
                </p>
              ) : (
                <ul className="space-y-2">
                  {tmTasks.slice(0, 4).map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-[var(--fg)]">{t.title}</span>
                      <span className="shrink-0 text-[var(--fg-subtle)]">
                        {formatMinutes(t.estimated_minutes)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* E. Roadmap Progress (all 6 phases) */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>12-Week Roadmap Progress</CardTitle>
            <CardDescription>Computed from your completed &amp; mastered topics</CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/roadmap">View Full Syllabus →</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {phaseProgress.length === 0 ? (
            <p className="text-xs text-[var(--fg-subtle)]">
              Run <code className="rounded bg-[var(--surface)] px-1">supabase/seed/0001_roadmap_seed.sql</code> to populate all 6 roadmap phases.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {phaseProgress.map(({ phase, done, total, pct }) => (
                <Link
                  key={phase.id}
                  href={`/roadmap?phase=${phase.phase_number}`}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-indigo-500/40 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-indigo-300">
                      Phase {phase.phase_number}
                    </span>
                    <span className="text-[var(--fg-subtle)]">{phase.subtitle}</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[var(--fg)]">{phase.title}</div>
                  <Progress value={pct} className="mt-3" />
                  <div className="mt-1.5 flex justify-between text-[11px] text-[var(--fg-subtle)]">
                    <span>
                      {done}/{total} topics
                    </span>
                    <span>{pct}%</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* F. Weak Topics & G. Upcoming Revisions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Weak Topics Needing Attention
            </CardTitle>
            <CardDescription>Based on low confidence ratings or assessment accuracy</CardDescription>
          </CardHeader>
          <CardContent>
            {weakTopics.length === 0 ? (
              <p className="text-xs text-[var(--fg-subtle)]">
                No weak topics flagged yet. Rate confidence inside topics or take a knowledge test to detect weak areas.
              </p>
            ) : (
              <ul className="space-y-2">
                {weakTopics.slice(0, 6).map((wp) => (
                  <li
                    key={wp.topic_id}
                    className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs"
                  >
                    <Link
                      href={`/roadmap/${wp.topic_id}`}
                      className="font-medium text-[var(--fg)] hover:text-indigo-300 truncate"
                    >
                      {topicTitleMap.get(wp.topic_id) || "Roadmap Topic"}
                    </Link>
                    <Badge variant="warning">
                      Confidence: {wp.confidence_rating ?? "—"}/5
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-indigo-400" />
              Upcoming Revisions
            </CardTitle>
            <CardDescription>Spaced-repetition queue ordered by due date</CardDescription>
          </CardHeader>
          <CardContent>
            {dueRevisions.length === 0 ? (
              <p className="text-xs text-[var(--fg-subtle)]">
                Revision queue is empty. Topics you mark low-confidence or miss in tests appear here automatically.
              </p>
            ) : (
              <ul className="space-y-2">
                {dueRevisions.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[var(--fg)]">{r.title}</div>
                      <div className="text-[11px] text-[var(--fg-subtle)]">
                        Due {r.next_revision_date} · Step {r.interval_step + 1}
                      </div>
                    </div>
                    <Badge variant={r.next_revision_date <= today ? "danger" : "default"}>
                      {r.next_revision_date <= today ? "Due" : "Upcoming"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
