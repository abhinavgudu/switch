"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Flame,
  ListChecks,
  MapPin,
  Rocket,
  Sparkles,
} from "lucide-react";
import { Badge, difficultyBadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMinutes } from "@/lib/utils";
import type {
  RoadmapPhase,
  RoadmapWeek,
  Subject,
  Technology,
  Topic,
  TopicStatus,
  UserTopicProgress,
} from "@/types/database";
import type { RoadmapSubtopicSummary } from "@/components/roadmap/roadmap-explorer";

export interface PhaseThemeConfig {
  gradient: string;
  softBg: string;
  border: string;
  activeBorder: string;
  text: string;
  bar: string;
  glow: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STATUS_STYLE: Record<
  TopicStatus,
  { label: string; dot: string; pill: string }
> = {
  not_started: {
    label: "Not Started",
    dot: "bg-slate-400",
    pill: "border-slate-500/30 bg-slate-500/10 text-slate-300",
  },
  in_progress: {
    label: "In Progress",
    dot: "bg-indigo-400",
    pill: "border-indigo-400/40 bg-indigo-500/15 text-indigo-200",
  },
  learned: {
    label: "Learned",
    dot: "bg-sky-400",
    pill: "border-sky-400/40 bg-sky-500/15 text-sky-200",
  },
  needs_revision: {
    label: "Needs Revision",
    dot: "bg-amber-400",
    pill: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  },
  mastered: {
    label: "Mastered",
    dot: "bg-emerald-400",
    pill: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  },
};

function DownArrowConnector({
  gradient,
  completed,
  label,
}: {
  gradient: string;
  completed?: boolean;
  label?: string;
}) {
  return (
    <div className="flex flex-col items-center py-1 select-none" aria-hidden="true">
      <div
        className={`h-4 w-0.5 rounded-full ${
          completed
            ? "bg-gradient-to-b from-emerald-400 to-emerald-500"
            : `bg-gradient-to-b ${gradient} opacity-60`
        }`}
      />
      <div
        className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-sm ${
          completed
            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
            : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
        }`}
      >
        <ArrowDown className="h-3 w-3" />
        {label && <span>{label}</span>}
      </div>
      <div
        className={`h-4 w-0.5 rounded-full ${
          completed
            ? "bg-gradient-to-b from-emerald-500 to-emerald-400"
            : `bg-gradient-to-b ${gradient} opacity-60`
        }`}
      />
    </div>
  );
}

export interface VerticalRoadmapFlowProps {
  steps: Topic[];
  totalStepsCount: number;
  stepNumberMap: Map<string, number>;
  firstPendingStepId: string | null;
  currentWeek: number;
  phaseMap: Map<string, RoadmapPhase>;
  weekMap: Map<string, RoadmapWeek>;
  subjectMap: Map<string, Subject>;
  techMap: Map<string, Technology>;
  progressMap: Map<string, UserTopicProgress>;
  subtopicsByTopic: Map<string, RoadmapSubtopicSummary[]>;
  completedSubSet: Set<string>;
  getTheme: (phaseNumber: number) => PhaseThemeConfig;
}

export function VerticalRoadmapFlow({
  steps,
  totalStepsCount,
  stepNumberMap,
  firstPendingStepId,
  currentWeek,
  phaseMap,
  weekMap,
  subjectMap,
  techMap,
  progressMap,
  subtopicsByTopic,
  completedSubSet,
  getTheme,
}: VerticalRoadmapFlowProps) {
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(() => new Set());

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const phaseTopicCounts = React.useMemo(() => {
    const counts = new Map<string, { total: number; done: number }>();
    for (const t of steps) {
      const subj = subjectMap.get(t.subject_id);
      if (!subj) continue;
      const entry = counts.get(subj.phase_id) ?? { total: 0, done: 0 };
      entry.total += 1;
      const st = progressMap.get(t.id)?.status ?? "not_started";
      if (st === "learned" || st === "mastered") entry.done += 1;
      counts.set(subj.phase_id, entry);
    }
    return counts;
  }, [steps, subjectMap, progressMap]);

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)]/90 p-4 sm:p-6">
      {/* Header bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300 border border-indigo-400/30">
              <Sparkles className="h-3 w-3" /> Guided Vertical Path
            </span>
            <span className="text-xs text-[var(--fg-subtle)]">
              {steps.length} of {totalStepsCount} steps shown
            </span>
          </div>
          <h2 className="mt-1.5 text-lg font-bold text-[var(--fg)]">
            Follow the Arrows Top to Bottom
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Start at Step 01 and follow each arrow down — every phase unlocks the next stage of your switch prep.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {firstPendingStepId && (
            <Button asChild size="sm">
              <Link href={`/roadmap/${firstPendingStepId}`}>
                <MapPin className="h-3.5 w-3.5" />
                Jump to Step {String(stepNumberMap.get(firstPendingStepId) ?? 1).padStart(2, "0")}
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Centered Vertical Roadmap Track */}
      <div className="mx-auto flex max-w-3xl flex-col items-center">
        {/* START NODE */}
        <div className="relative flex items-center gap-3 rounded-2xl border border-emerald-400/50 bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-cyan-500/20 px-5 py-3 shadow-lg shadow-emerald-500/10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-md">
            <Rocket className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Start Here
            </div>
            <div className="text-sm font-bold text-white">
              Day 1 → Begin Your Career Switch Roadmap
            </div>
          </div>
        </div>

        <DownArrowConnector gradient="from-emerald-400 to-indigo-500" label="Start Step 01" />

        {/* STEPS SEQUENCE */}
        {steps.map((topic, idx) => {
          const subj = subjectMap.get(topic.subject_id);
          const phase = subj ? phaseMap.get(subj.phase_id) : undefined;
          const week = topic.week_id ? weekMap.get(topic.week_id) : undefined;
          const tech = subj?.technology_id ? techMap.get(subj.technology_id) : undefined;
          const theme = getTheme(phase?.phase_number ?? 1);
          const PhaseIcon = theme.icon;

          const stepNo = stepNumberMap.get(topic.id) ?? idx + 1;
          const prog = progressMap.get(topic.id);
          const status: TopicStatus = prog?.status ?? "not_started";
          const statusMeta = STATUS_STYLE[status];
          const isDone = status === "learned" || status === "mastered";
          const isCurrent = topic.id === firstPendingStepId;

          const subs = subtopicsByTopic.get(topic.id) ?? [];
          const doneSubs = subs.filter((s) => completedSubSet.has(s.id)).length;
          const subPct = subs.length > 0 ? Math.round((doneSubs / subs.length) * 100) : 0;
          const isExpanded = expandedIds.has(topic.id);

          const prevTopic = idx > 0 ? steps[idx - 1] : null;
          const prevSubj = prevTopic ? subjectMap.get(prevTopic.subject_id) : undefined;
          const showPhaseBanner = Boolean(phase && phase.id !== prevSubj?.phase_id);
          const showWeekBanner = Boolean(week && week.id !== prevTopic?.week_id);

          const phaseCounts = phase ? phaseTopicCounts.get(phase.id) : undefined;
          const phasePct =
            phaseCounts && phaseCounts.total > 0
              ? Math.round((phaseCounts.done / phaseCounts.total) * 100)
              : 0;

          const nextTopic = idx < steps.length - 1 ? steps[idx + 1] : null;
          const nextSubj = nextTopic ? subjectMap.get(nextTopic.subject_id) : undefined;
          const nextPhase = nextSubj ? phaseMap.get(nextSubj.phase_id) : undefined;
          const crossesPhase = nextPhase && phase && nextPhase.id !== phase.id;

          return (
            <React.Fragment key={topic.id}>
              {/* PHASE MILESTONE NODE */}
              {showPhaseBanner && phase && (
                <>
                  <div
                    className={`w-full rounded-2xl border ${theme.activeBorder} bg-gradient-to-r from-[var(--surface)] via-[var(--card)] to-[var(--surface)] p-4 shadow-md ${theme.glow}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${theme.gradient} text-white shadow`}
                        >
                          <PhaseIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-md bg-gradient-to-r ${theme.gradient} px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white`}
                            >
                              Phase {phase.phase_number}
                            </span>
                            <span className="text-[11px] font-medium text-[var(--fg-muted)]">
                              Weeks {phase.start_week}–{phase.end_week} · {phase.estimated_hours}h
                            </span>
                          </div>
                          <h3 className="mt-0.5 text-base font-bold text-[var(--fg)]">
                            {phase.title}
                          </h3>
                        </div>
                      </div>

                      {phaseCounts && (
                        <div className="flex items-center gap-2.5">
                          <div className="text-right">
                            <div className={`text-xs font-bold ${theme.text}`}>{phasePct}%</div>
                            <div className="text-[10px] text-[var(--fg-subtle)]">
                              {phaseCounts.done}/{phaseCounts.total} done
                            </div>
                          </div>
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-[var(--bg)]">
                            <div
                              className={`h-full rounded-full ${theme.bar}`}
                              style={{ width: `${phasePct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <DownArrowConnector gradient={theme.gradient} />
                </>
              )}

              {/* WEEK LABEL PILL */}
              {showWeekBanner && week && (
                <div className="mb-2 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 text-[11px]">
                  <span className={`font-bold uppercase tracking-wider ${theme.text}`}>
                    Week {week.week_number}
                  </span>
                  <span className="text-[var(--fg-muted)]">· {week.title}</span>
                  {week.week_number === currentWeek && (
                    <Badge variant="success" className="text-[10px]">
                      Current Week
                    </Badge>
                  )}
                </div>
              )}

              {/* TOPIC STEP CARD */}
              <div
                className={`group relative w-full rounded-2xl border bg-[var(--surface)] p-4 transition-all duration-200 ${
                  isCurrent
                    ? `${theme.activeBorder} ring-2 ring-indigo-500/30 shadow-lg ${theme.glow}`
                    : isDone
                      ? "border-emerald-500/40 bg-emerald-950/10"
                      : `${theme.border} hover:border-[var(--border)] hover:bg-[var(--card-hover)]`
                }`}
              >
                {/* Colorful top accent bar */}
                <div
                  className={`absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-gradient-to-r ${
                    isDone ? "from-emerald-400 to-teal-400" : theme.gradient
                  }`}
                />

                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                  {/* Step Number Circle */}
                  <div className="flex items-center gap-3 sm:flex-col sm:items-center sm:gap-1.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold shadow-sm ${
                        isDone
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/50"
                          : isCurrent
                            ? `bg-gradient-to-br ${theme.gradient} text-white shadow-md`
                            : `${theme.softBg} ${theme.text} border ${theme.border}`
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        String(stepNo).padStart(2, "0")
                      )}
                    </div>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white animate-pulse">
                        <Flame className="h-2.5 w-2.5" /> Next
                      </span>
                    )}
                  </div>

                  {/* Main Info */}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.pill}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                        {statusMeta.label}
                      </span>
                      <Badge variant={difficultyBadgeVariant(topic.difficulty)} className="text-[10px]">
                        {topic.difficulty}
                      </Badge>
                      {tech && (
                        <span
                          className={`rounded-md border ${theme.border} ${theme.softBg} px-2 py-0.5 text-[10px] font-semibold ${theme.text}`}
                        >
                          {tech.name}
                        </span>
                      )}
                      {subj && (
                        <span className="text-[10px] text-[var(--fg-subtle)]">
                          {subj.name}
                        </span>
                      )}
                    </div>

                    <div>
                      <Link
                        href={`/roadmap/${topic.id}`}
                        className="text-base font-bold text-[var(--fg)] transition-colors hover:text-white hover:underline"
                      >
                        {topic.title}
                      </Link>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                        {topic.overview}
                      </p>
                    </div>

                    {/* Subtopic bar + Meta + Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--fg-subtle)]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatMinutes(topic.estimated_minutes)}
                        </span>
                        {subs.length > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <ListChecks className="h-3.5 w-3.5" />
                            <span>
                              {doneSubs}/{subs.length} subtopics ({subPct}%)
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {subs.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(topic.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] cursor-pointer"
                          >
                            {isExpanded ? (
                              <>
                                Hide Subtopics <ChevronUp className="h-3.5 w-3.5" />
                              </>
                            ) : (
                              <>
                                Subtopics ({subs.length}) <ChevronDown className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>
                        )}
                        <Link
                          href={`/roadmap/${topic.id}`}
                          className={`inline-flex items-center gap-1 rounded-lg bg-gradient-to-r ${theme.gradient} px-3 py-1 text-[11px] font-semibold text-white shadow-sm transition-opacity hover:opacity-90`}
                        >
                          Study <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    {/* Expandable Subtopics Checklist */}
                    {isExpanded && subs.length > 0 && (
                      <div className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg)]/70 p-3">
                        <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          What you will cover in Step {String(stepNo).padStart(2, "0")}
                        </div>
                        <ul className="grid gap-1.5 sm:grid-cols-2">
                          {subs.map((s) => {
                            const subDone = completedSubSet.has(s.id);
                            return (
                              <li
                                key={s.id}
                                className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[11px] ${
                                  subDone
                                    ? "bg-emerald-500/10 text-emerald-300 line-through opacity-80"
                                    : "bg-[var(--surface)]/70 text-[var(--fg-muted)]"
                                }`}
                              >
                                <span className="flex items-center gap-1.5 min-w-0">
                                  {subDone ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                  ) : (
                                    <Circle className="h-3.5 w-3.5 shrink-0 text-[var(--fg-subtle)]" />
                                  )}
                                  <span className="truncate">{s.title}</span>
                                </span>
                                <span className="shrink-0 text-[10px] text-[var(--fg-subtle)]">
                                  {s.estimated_minutes}m
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ARROW TO NEXT STEP */}
              {idx < steps.length - 1 && (
                <DownArrowConnector
                  gradient={theme.gradient}
                  completed={isDone}
                  label={
                    crossesPhase && nextPhase
                      ? `Next: Phase ${nextPhase.phase_number}`
                      : undefined
                  }
                />
              )}
            </React.Fragment>
          );
        })}

        {/* GOAL / FINISH NODE */}
        <DownArrowConnector gradient="from-rose-500 to-amber-400" />
        <div className="flex items-center gap-3 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-fuchsia-500/20 px-6 py-3.5 shadow-lg shadow-amber-500/10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-slate-950 shadow-md">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Destination Reached
            </div>
            <div className="text-sm font-bold text-white">
              Interview Ready · Switch Confidently
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
