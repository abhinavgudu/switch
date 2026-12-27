"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Cloud,
  Code2,
  Flame,
  Layers,
  LayoutGrid,
  ListChecks,
  Network,
  Rocket,
  Search,
  Sparkles,
  Star,
  Target,
  X,
} from "lucide-react";
import { Badge, difficultyBadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export interface RoadmapSubtopicSummary {
  id: string;
  topic_id: string;
  title: string;
  estimated_minutes: number;
}

export interface RoadmapExplorerProps {
  phases: RoadmapPhase[];
  weeks: RoadmapWeek[];
  technologies: Technology[];
  subjects: Subject[];
  topics: Topic[];
  subtopics: RoadmapSubtopicSummary[];
  topicProgress: UserTopicProgress[];
  completedSubtopicIds: string[];
  resourceCounts: Record<string, number>;
  currentWeek: number;
}

interface PhaseTheme {
  gradient: string;
  softBg: string;
  border: string;
  activeBorder: string;
  text: string;
  bar: string;
  glow: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PHASE_THEMES: Record<number, PhaseTheme> = {
  1: {
    gradient: "from-indigo-500 via-blue-500 to-sky-400",
    softBg: "bg-indigo-500/10",
    border: "border-indigo-500/25",
    activeBorder: "border-indigo-400/70",
    text: "text-indigo-300",
    bar: "bg-gradient-to-r from-indigo-500 to-sky-400",
    glow: "shadow-indigo-500/20",
    icon: Code2,
  },
  2: {
    gradient: "from-emerald-500 via-teal-500 to-cyan-400",
    softBg: "bg-emerald-500/10",
    border: "border-emerald-500/25",
    activeBorder: "border-emerald-400/70",
    text: "text-emerald-300",
    bar: "bg-gradient-to-r from-emerald-500 to-teal-400",
    glow: "shadow-emerald-500/20",
    icon: Layers,
  },
  3: {
    gradient: "from-violet-500 via-purple-500 to-fuchsia-400",
    softBg: "bg-violet-500/10",
    border: "border-violet-500/25",
    activeBorder: "border-violet-400/70",
    text: "text-violet-300",
    bar: "bg-gradient-to-r from-violet-500 to-fuchsia-400",
    glow: "shadow-violet-500/20",
    icon: Network,
  },
  4: {
    gradient: "from-cyan-400 via-sky-500 to-blue-500",
    softBg: "bg-cyan-500/10",
    border: "border-cyan-500/25",
    activeBorder: "border-cyan-400/70",
    text: "text-cyan-300",
    bar: "bg-gradient-to-r from-cyan-400 to-blue-500",
    glow: "shadow-cyan-500/20",
    icon: Sparkles,
  },
  5: {
    gradient: "from-amber-400 via-orange-500 to-red-400",
    softBg: "bg-amber-500/10",
    border: "border-amber-500/25",
    activeBorder: "border-amber-400/70",
    text: "text-amber-300",
    bar: "bg-gradient-to-r from-amber-400 to-orange-500",
    glow: "shadow-amber-500/20",
    icon: Cloud,
  },
  6: {
    gradient: "from-rose-500 via-pink-500 to-fuchsia-400",
    softBg: "bg-rose-500/10",
    border: "border-rose-500/25",
    activeBorder: "border-rose-400/70",
    text: "text-rose-300",
    bar: "bg-gradient-to-r from-rose-500 to-pink-400",
    glow: "shadow-rose-500/20",
    icon: Briefcase,
  },
};

function getTheme(phaseNumber: number): PhaseTheme {
  return PHASE_THEMES[((phaseNumber - 1) % 6) + 1] ?? PHASE_THEMES[1];
}

const STATUS_META: Record<
  TopicStatus,
  { label: string; dot: string; cardAccent: string; pill: string }
> = {
  not_started: {
    label: "Not Started",
    dot: "bg-slate-500",
    cardAccent: "border-l-slate-600/60",
    pill: "border-slate-500/30 bg-slate-500/10 text-slate-300",
  },
  in_progress: {
    label: "In Progress",
    dot: "bg-indigo-400",
    cardAccent: "border-l-indigo-500",
    pill: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
  },
  learned: {
    label: "Learned",
    dot: "bg-sky-400",
    cardAccent: "border-l-sky-400",
    pill: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  },
  needs_revision: {
    label: "Needs Revision",
    dot: "bg-amber-400",
    cardAccent: "border-l-amber-400",
    pill: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  },
  mastered: {
    label: "Mastered",
    dot: "bg-emerald-400",
    cardAccent: "border-l-emerald-400",
    pill: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
};

const PRIORITY_STYLE: Record<string, string> = {
  critical: "text-rose-300 bg-rose-500/15 border-rose-500/30",
  high: "text-amber-300 bg-amber-500/15 border-amber-500/30",
  medium: "text-sky-300 bg-sky-500/15 border-sky-500/30",
  low: "text-slate-300 bg-slate-500/15 border-slate-500/30",
};

function ProgressRing({
  percent,
  size = 96,
  stroke = 8,
}: {
  percent: number;
  size?: number;
  stroke?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="-rotate-90" width={size} height={size}>
        <defs>
          <linearGradient id="roadmap-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="50%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.18)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#roadmap-ring-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-[var(--fg)]">{clamped}%</span>
        <span className="text-[9px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]">
          Done
        </span>
      </div>
    </div>
  );
}

export function RoadmapExplorer({
  phases,
  weeks,
  technologies,
  subjects,
  topics,
  subtopics,
  topicProgress,
  completedSubtopicIds,
  resourceCounts,
  currentWeek,
}: RoadmapExplorerProps) {
  const [selectedPhase, setSelectedPhase] = React.useState<number | "all">("all");
  const [statusFilter, setStatusFilter] = React.useState<TopicStatus | "all">("all");
  const [difficultyFilter, setDifficultyFilter] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"path" | "phases" | "grid">("path");
  const [collapsedPhases, setCollapsedPhases] = React.useState<Set<string>>(() => new Set());
  const [expandedTopics, setExpandedTopics] = React.useState<Set<string>>(() => new Set());

  const progressMap = React.useMemo(
    () => new Map(topicProgress.map((p) => [p.topic_id, p])),
    [topicProgress]
  );
  const completedSubSet = React.useMemo(
    () => new Set(completedSubtopicIds),
    [completedSubtopicIds]
  );
  const techMap = React.useMemo(
    () => new Map(technologies.map((t) => [t.id, t])),
    [technologies]
  );
  const subjectMap = React.useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );
  const phaseMap = React.useMemo(
    () => new Map(phases.map((p) => [p.id, p])),
    [phases]
  );
  const subtopicsByTopic = React.useMemo(() => {
    const map = new Map<string, RoadmapSubtopicSummary[]>();
    for (const st of subtopics) {
      const list = map.get(st.topic_id) ?? [];
      list.push(st);
      map.set(st.topic_id, list);
    }
    return map;
  }, [subtopics]);

  const weekMap = React.useMemo(
    () => new Map(weeks.map((w) => [w.id, w])),
    [weeks]
  );

  // Exact sequential study order across all phases -> weeks -> subjects -> topics
  const orderedSteps = React.useMemo(() => {
    return [...topics].sort((a, b) => {
      const subjA = subjectMap.get(a.subject_id);
      const subjB = subjectMap.get(b.subject_id);
      const phaseA = subjA ? phaseMap.get(subjA.phase_id)?.phase_number ?? 99 : 99;
      const phaseB = subjB ? phaseMap.get(subjB.phase_id)?.phase_number ?? 99 : 99;
      if (phaseA !== phaseB) return phaseA - phaseB;

      const weekA = a.week_id ? weekMap.get(a.week_id)?.week_number ?? 99 : 99;
      const weekB = b.week_id ? weekMap.get(b.week_id)?.week_number ?? 99 : 99;
      if (weekA !== weekB) return weekA - weekB;

      const subjOrdA = subjA?.sort_order ?? 99;
      const subjOrdB = subjB?.sort_order ?? 99;
      if (subjOrdA !== subjOrdB) return subjOrdA - subjOrdB;

      return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    });
  }, [topics, subjectMap, phaseMap, weekMap]);

  const stepNumberMap = React.useMemo(() => {
    const map = new Map<string, number>();
    orderedSteps.forEach((t, i) => map.set(t.id, i + 1));
    return map;
  }, [orderedSteps]);

  const nextTopicInOrderMap = React.useMemo(() => {
    const map = new Map<string, Topic>();
    for (let i = 0; i < orderedSteps.length - 1; i++) {
      map.set(orderedSteps[i].id, orderedSteps[i + 1]);
    }
    return map;
  }, [orderedSteps]);

  const firstPendingStepId = React.useMemo(() => {
    const found = orderedSteps.find((t) => {
      const st = progressMap.get(t.id)?.status ?? "not_started";
      return st !== "learned" && st !== "mastered";
    });
    return found?.id ?? null;
  }, [orderedSteps, progressMap]);

  // Overall stats
  const totalTopics = topics.length;
  const totalSubtopics = subtopics.length;
  const doneSubtopics = subtopics.filter((s) => completedSubSet.has(s.id)).length;
  const totalMinutes = topics.reduce((sum, t) => sum + (t.estimated_minutes ?? 0), 0);
  const statusCounts = React.useMemo(() => {
    const counts: Record<TopicStatus, number> = {
      not_started: 0,
      in_progress: 0,
      learned: 0,
      needs_revision: 0,
      mastered: 0,
    };
    for (const t of topics) {
      const st = progressMap.get(t.id)?.status ?? "not_started";
      counts[st] += 1;
    }
    return counts;
  }, [topics, progressMap]);

  const completedTopicsCount = statusCounts.learned + statusCounts.mastered;
  const overallPercent =
    totalTopics > 0 ? Math.round((completedTopicsCount / totalTopics) * 100) : 0;

  // Smart "Up Next" recommendation
  const upNextTopic = React.useMemo(() => {
    const priorityRank: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    const candidates = topics.filter((t) => {
      const st = progressMap.get(t.id)?.status ?? "not_started";
      return st === "in_progress" || st === "needs_revision" || st === "not_started";
    });
    candidates.sort((a, b) => {
      const stA = progressMap.get(a.id)?.status ?? "not_started";
      const stB = progressMap.get(b.id)?.status ?? "not_started";
      if (stA === "in_progress" && stB !== "in_progress") return -1;
      if (stB === "in_progress" && stA !== "in_progress") return 1;
      if (stA === "needs_revision" && stB !== "needs_revision") return -1;
      if (stB === "needs_revision" && stA !== "needs_revision") return 1;
      return (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3) || a.sort_order - b.sort_order;
    });
    return candidates[0] ?? null;
  }, [topics, progressMap]);

  // Filtering logic
  const normalizedSearch = search.trim().toLowerCase();
  const matchesTopic = React.useCallback(
    (topic: Topic) => {
      const prog = progressMap.get(topic.id);
      const st: TopicStatus = prog?.status ?? "not_started";
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (difficultyFilter !== "all" && topic.difficulty !== difficultyFilter) return false;
      if (normalizedSearch) {
        const subj = subjectMap.get(topic.subject_id);
        const tech = subj ? techMap.get(subj.technology_id) : undefined;
        const haystack = [
          topic.title,
          topic.overview,
          subj?.name ?? "",
          tech?.name ?? "",
          ...(topic.learning_objectives ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedSearch)) return false;
      }
      return true;
    },
    [progressMap, statusFilter, difficultyFilter, normalizedSearch, subjectMap, techMap]
  );

  const visiblePhases = phases.filter(
    (p) => selectedPhase === "all" || p.phase_number === selectedPhase
  );

  const flatFilteredTopics = React.useMemo(() => {
    const allowedPhaseIds = new Set(visiblePhases.map((p) => p.id));
    return topics.filter((t) => {
      const subj = subjectMap.get(t.subject_id);
      if (!subj || !allowedPhaseIds.has(subj.phase_id)) return false;
      return matchesTopic(t);
    });
  }, [topics, visiblePhases, subjectMap, matchesTopic]);

  const togglePhaseCollapse = (phaseId: string) => {
    setCollapsedPhases((prev) => {
      const next = new Set(prev);
      if (next.has(phaseId)) next.delete(phaseId);
      else next.add(phaseId);
      return next;
    });
  };

  const toggleTopicExpand = (topicId: string) => {
    setExpandedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
  };

  const clearFilters = () => {
    setSelectedPhase("all");
    setStatusFilter("all");
    setDifficultyFilter("all");
    setSearch("");
  };

  const hasActiveFilters =
    selectedPhase !== "all" ||
    statusFilter !== "all" ||
    difficultyFilter !== "all" ||
    normalizedSearch.length > 0;

  const renderTopicCard = (topic: Topic, theme: PhaseTheme) => {
    const prog = progressMap.get(topic.id);
    const st: TopicStatus = prog?.status ?? "not_started";
    const meta = STATUS_META[st];
    const subs = subtopicsByTopic.get(topic.id) ?? [];
    const doneSubs = subs.filter((s) => completedSubSet.has(s.id)).length;
    const subPct = subs.length > 0 ? Math.round((doneSubs / subs.length) * 100) : 0;
    const isExpanded = expandedTopics.has(topic.id);
    const subj = subjectMap.get(topic.subject_id);
    const tech = subj ? techMap.get(subj.technology_id) : undefined;
    const resCount = resourceCounts[topic.id] ?? 0;
    const stepNo = stepNumberMap.get(topic.id) ?? 0;
    const isCurrentStep = topic.id === firstPendingStepId;
    const nextTopic = nextTopicInOrderMap.get(topic.id);

    return (
      <div
        key={topic.id}
        className={`group flex flex-col justify-between rounded-xl border border-l-4 ${
          isCurrentStep
            ? "border-indigo-400/70 ring-1 ring-inset ring-indigo-400/30"
            : "border-[var(--border)]"
        } ${meta.cardAccent} bg-[var(--surface)]/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--card-hover)] hover:shadow-lg ${theme.glow}`}
      >
        <div className="space-y-2.5">
          {/* Top metadata row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold text-white bg-gradient-to-r ${theme.gradient}`}
            >
              Step {String(stepNo).padStart(2, "0")}
            </span>
            {isCurrentStep && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {stepNo === 1 && st === "not_started" ? "START HERE" : "NEXT UP"}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.pill}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
            <Badge variant={difficultyBadgeVariant(topic.difficulty)} className="text-[10px]">
              {topic.difficulty}
            </Badge>
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${
                PRIORITY_STYLE[topic.priority] ?? PRIORITY_STYLE.medium
              }`}
            >
              {topic.priority === "critical" && <Flame className="mr-0.5 h-2.5 w-2.5" />}
              {topic.priority}
            </span>
            {tech && (
              <span className="ml-auto rounded-md border border-[var(--border-subtle)] bg-[var(--card)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
                {tech.name}
              </span>
            )}
          </div>

          {/* Title & overview */}
          <div>
            <Link
              href={`/roadmap/${topic.id}`}
              className="text-sm font-semibold leading-snug text-[var(--fg)] transition-colors group-hover:text-white hover:underline"
            >
              {topic.title}
            </Link>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--fg-muted)]">
              {topic.overview}
            </p>
            {nextTopic && (
              <div className="mt-1.5 text-[10px] text-[var(--fg-subtle)] truncate">
                Then →{" "}
                <span className="text-[var(--fg-muted)] font-medium">
                  Step {String(stepNumberMap.get(nextTopic.id) ?? 0).padStart(2, "0")}: {nextTopic.title}
                </span>
              </div>
            )}
          </div>

          {/* Subtopic progress bar */}
          {subs.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 text-[var(--fg-subtle)]">
                  <ListChecks className="h-3 w-3" />
                  {doneSubs}/{subs.length} subtopics
                </span>
                <span className={`font-semibold ${theme.text}`}>{subPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--card)]">
                <div
                  className={`h-full rounded-full ${theme.bar} transition-all duration-500`}
                  style={{ width: `${subPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Expandable quick preview of objectives & subtopics */}
          {isExpanded && (
            <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg)]/60 p-3 text-xs">
              {topic.learning_objectives.length > 0 && (
                <div>
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                    <Target className="h-3 w-3" /> Learning Objectives
                  </div>
                  <ul className="space-y-1 pl-1 text-[11px] text-[var(--fg-muted)]">
                    {topic.learning_objectives.slice(0, 4).map((obj) => (
                      <li key={obj} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-indigo-400" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {subs.length > 0 && (
                <div>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    Subtopics Checklist
                  </div>
                  <ul className="space-y-1 text-[11px]">
                    {subs.map((s) => {
                      const done = completedSubSet.has(s.id);
                      return (
                        <li
                          key={s.id}
                          className={`flex items-center justify-between gap-2 ${
                            done ? "text-emerald-300 line-through opacity-80" : "text-[var(--fg-muted)]"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            {done ? (
                              <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                            ) : (
                              <Circle className="h-3 w-3 shrink-0 text-[var(--fg-subtle)]" />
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
          )}
        </div>

        {/* Footer row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-2.5 text-[var(--fg-subtle)]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatMinutes(topic.estimated_minutes)}
            </span>
            {prog?.confidence_rating && (
              <span className="inline-flex items-center gap-0.5 text-amber-300">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {prog.confidence_rating}/5
              </span>
            )}
            {prog && Number(prog.mastery_score) > 0 && (
              <span className="font-semibold text-emerald-300">
                {Math.round(Number(prog.mastery_score))}% mastery
              </span>
            )}
            {resCount > 0 && (
              <span className="inline-flex items-center gap-1 text-sky-300">
                <BookOpen className="h-3 w-3" />
                {resCount} docs
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {(subs.length > 0 || topic.learning_objectives.length > 0) && (
              <button
                type="button"
                onClick={() => toggleTopicExpand(topic.id)}
                className="inline-flex items-center gap-0.5 rounded-md border border-[var(--border)] px-2 py-1 text-[10px] font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--card)] hover:text-[var(--fg)] cursor-pointer"
              >
                {isExpanded ? (
                  <>
                    Hide <ChevronUp className="h-3 w-3" />
                  </>
                ) : (
                  <>
                    Preview <ChevronDown className="h-3 w-3" />
                  </>
                )}
              </button>
            )}
            <Link
              href={`/roadmap/${topic.id}`}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-semibold text-white bg-gradient-to-r ${theme.gradient} shadow-sm transition-opacity hover:opacity-90`}
            >
              Study <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Vibrant Hero Overview Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/70 via-[#11192e] to-fuchsia-950/40 p-6 shadow-xl">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-fuchsia-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/20 px-3 py-1 text-[11px] font-semibold text-indigo-200">
                <Rocket className="h-3.5 w-3.5" />
                12-Week Switch Blueprint
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                <Flame className="h-3.5 w-3.5" />
                Active: Week {currentWeek} of 12
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Your Career Switch{" "}
              <span className="bg-gradient-to-r from-indigo-300 via-purple-300 to-cyan-300 bg-clip-text text-transparent">
                Learning Journey
              </span>
            </h1>

            <p className="text-sm leading-relaxed text-slate-300">
              6 color-coded phases taking you from Core Java &amp; DSA to full-stack interviews.
              Start sending targeted job applications from{" "}
              <strong className="text-emerald-300">Week 5</strong> once backend + DSA basics click!
            </p>

            {/* Quick stat chips */}
            <div className="flex flex-wrap gap-2 pt-1">
              <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
                <span className="font-bold text-white">{totalTopics}</span>{" "}
                <span className="text-slate-300">Topics</span>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
                <span className="font-bold text-sky-300">
                  {doneSubtopics}/{totalSubtopics}
                </span>{" "}
                <span className="text-slate-300">Subtopics</span>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
                <span className="font-bold text-emerald-300">{statusCounts.mastered}</span>{" "}
                <span className="text-slate-300">Mastered</span>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
                <span className="font-bold text-amber-300">{statusCounts.needs_revision}</span>{" "}
                <span className="text-slate-300">Revision</span>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
                <span className="font-bold text-violet-300">{formatMinutes(totalMinutes)}</span>{" "}
                <span className="text-slate-300">Total Plan</span>
              </div>
            </div>
          </div>

          {/* Right side: Progress ring + Up Next */}
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <ProgressRing percent={overallPercent} size={104} stroke={9} />
            {upNextTopic && (
              <Link
                href={`/roadmap/${upNextTopic.id}`}
                className="group flex max-w-xs items-center gap-3 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-2.5 text-left transition-all hover:border-indigo-300/60 hover:bg-indigo-500/25"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                    Up Next Recommended
                  </div>
                  <div className="truncate text-xs font-semibold text-white">
                    {upNextTopic.title}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-indigo-300 transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 2. Interactive 6-Phase Color-Coded Journey Selector */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {phases.map((phase) => {
          const theme = getTheme(phase.phase_number);
          const Icon = theme.icon;
          const pSubIds = new Set(
            subjects.filter((s) => s.phase_id === phase.id).map((s) => s.id)
          );
          const pTopics = topics.filter((t) => pSubIds.has(t.subject_id));
          const done = pTopics.filter((t) => {
            const st = progressMap.get(t.id)?.status;
            return st === "learned" || st === "mastered";
          }).length;
          const pct = pTopics.length > 0 ? Math.round((done / pTopics.length) * 100) : 0;
          const isActive = selectedPhase === phase.phase_number;
          const isCurrent = currentWeek >= phase.start_week && currentWeek <= phase.end_week;

          return (
            <button
              key={phase.id}
              type="button"
              onClick={() =>
                setSelectedPhase(isActive ? "all" : phase.phase_number)
              }
              className={`relative overflow-hidden rounded-xl border p-3.5 text-left transition-all duration-200 cursor-pointer ${
                isActive
                  ? `${theme.activeBorder} bg-[var(--card-hover)] shadow-lg ${theme.glow} -translate-y-0.5`
                  : `${theme.border} bg-[var(--card)] hover:bg-[var(--card-hover)]`
              }`}
            >
              <div className={`h-1 w-full rounded-full bg-gradient-to-r ${theme.gradient} mb-2.5`} />
              <div className="flex items-center justify-between gap-2">
                <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${theme.softBg} ${theme.text}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-semibold text-[var(--fg-subtle)]">
                  W{phase.start_week}–W{phase.end_week}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <span className={`text-[10px] font-bold uppercase ${theme.text}`}>
                  Phase {phase.phase_number}
                </span>
                {isCurrent && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" title="Current phase" />
                )}
              </div>
              <div className="mt-0.5 line-clamp-1 text-xs font-semibold text-[var(--fg)]">
                {phase.title}
              </div>
              <div className="mt-2.5 space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                  <div
                    className={`h-full rounded-full ${theme.bar} transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-[var(--fg-subtle)]">
                  <span>
                    {done}/{pTopics.length}
                  </span>
                  <span className={`font-semibold ${theme.text}`}>{pct}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Filter, Search & View Mode Bar */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--fg-subtle)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics, skills, objectives, Java, Kafka, React..."
              className="pl-9 pr-8"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-2.5 text-[var(--fg-subtle)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("path")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "path"
                    ? "bg-indigo-600 text-white"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <Target className="h-3.5 w-3.5" /> Step-by-Step
              </button>
              <button
                type="button"
                onClick={() => setViewMode("phases")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "phases"
                    ? "bg-indigo-600 text-white"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <Layers className="h-3.5 w-3.5" /> Phases
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-indigo-600 text-white"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> All Topics
              </button>
            </div>

            {viewMode === "phases" && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCollapsedPhases(new Set())}
                >
                  Expand All
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCollapsedPhases(new Set(phases.map((p) => p.id)))}
                >
                  Collapse All
                </Button>
              </>
            )}

            {hasActiveFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-3.5 w-3.5" /> Reset
              </Button>
            )}
          </div>
        </div>

        {/* Status & Difficulty Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              statusFilter === "all"
                ? "border-indigo-400 bg-indigo-500/20 text-indigo-200"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            All ({totalTopics})
          </button>
          {(
            [
              ["not_started", statusCounts.not_started],
              ["in_progress", statusCounts.in_progress],
              ["learned", statusCounts.learned],
              ["needs_revision", statusCounts.needs_revision],
              ["mastered", statusCounts.mastered],
            ] as Array<[TopicStatus, number]>
          ).map(([st, cnt]) => {
            const meta = STATUS_META[st];
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(active ? "all" : st)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? meta.pill
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                {meta.label} ({cnt})
              </button>
            );
          })}

          <span className="mx-1 hidden h-4 w-px bg-[var(--border)] sm:inline-block" />

          {(["easy", "medium", "hard"] as const).map((diff) => {
            const active = difficultyFilter === diff;
            return (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficultyFilter(active ? "all" : diff)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                  active
                    ? diff === "easy"
                      ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-300"
                      : diff === "hard"
                        ? "border-rose-500/50 bg-rose-500/20 text-rose-300"
                        : "border-amber-500/50 bg-amber-500/20 text-amber-300"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {diff}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Main Roadmap Content */}
      {viewMode === "path" ? (
        (() => {
          const allowedPhaseIds = new Set(visiblePhases.map((p) => p.id));
          const steps = orderedSteps.filter((t) => {
            const subj = subjectMap.get(t.subject_id);
            if (!subj || !allowedPhaseIds.has(subj.phase_id)) return false;
            return matchesTopic(t);
          });

          if (steps.length === 0) {
            return (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 p-10 text-center">
                <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-amber-400" />
                <p className="text-sm font-medium text-[var(--fg)]">No topics match your filters</p>
                <Button variant="outline" size="sm" className="mt-3" onClick={clearFilters}>
                  Clear Filters
                </Button>
              </div>
            );
          }

          let lastPhaseId = "";
          let lastWeekId = "";

          return (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[var(--fg)]">
                    Recommended Study Sequence (Step 1 → Step {orderedSteps.length})
                  </h2>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Follow the numbered path top to bottom — each step builds directly on the previous one.
                  </p>
                </div>
                {firstPendingStepId && (
                  <Button asChild size="sm">
                    <Link href={`/roadmap/${firstPendingStepId}`}>
                      Jump to Step {String(stepNumberMap.get(firstPendingStepId) ?? 1).padStart(2, "0")}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
              </div>

              <div className="relative space-y-4">
                {steps.map((topic, idx) => {
                  const subj = subjectMap.get(topic.subject_id);
                  const phase = subj ? phaseMap.get(subj.phase_id) : undefined;
                  const week = topic.week_id ? weekMap.get(topic.week_id) : undefined;
                  const theme = getTheme(phase?.phase_number ?? 1);
                  const stepNo = stepNumberMap.get(topic.id) ?? idx + 1;
                  const prog = progressMap.get(topic.id);
                  const st: TopicStatus = prog?.status ?? "not_started";
                  const isDone = st === "learned" || st === "mastered";
                  const isCurrent = topic.id === firstPendingStepId;

                  const showPhaseBanner = phase && phase.id !== lastPhaseId;
                  const showWeekBanner = week && week.id !== lastWeekId;
                  if (phase) lastPhaseId = phase.id;
                  if (week) lastWeekId = week.id;

                  return (
                    <React.Fragment key={topic.id}>
                      {showPhaseBanner && phase && (
                        <div className={`${idx > 0 ? "pt-4" : ""}`}>
                          <div
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border ${theme.border} ${theme.softBg} px-4 py-2.5`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`rounded-lg px-2.5 py-1 text-xs font-bold text-white bg-gradient-to-r ${theme.gradient}`}
                              >
                                PHASE {phase.phase_number}
                              </span>
                              <span className="text-sm font-bold text-[var(--fg)]">
                                {phase.title}
                              </span>
                            </div>
                            <span className="text-[11px] font-medium text-[var(--fg-muted)]">
                              Weeks {phase.start_week}–{phase.end_week} · {phase.estimated_hours}h
                            </span>
                          </div>
                        </div>
                      )}

                      {showWeekBanner && week && (
                        <div className="pl-12 sm:pl-14 flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                            Week {week.week_number}: {week.title}
                          </span>
                          {week.week_number === currentWeek && (
                            <Badge variant="success" className="text-[10px]">
                              Current Week
                            </Badge>
                          )}
                        </div>
                      )}

                      <div className="relative flex gap-3 sm:gap-4">
                        {/* Vertical connector line */}
                        {idx < steps.length - 1 && (
                          <div
                            className={`absolute left-[17px] top-10 -bottom-4 w-0.5 sm:left-[19px] ${
                              isDone ? "bg-emerald-500/60" : "bg-[var(--border)]"
                            }`}
                          />
                        )}

                        {/* Step number circle */}
                        <div className="relative z-10 flex shrink-0 flex-col items-center pt-3">
                          <div
                            className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                              isDone
                                ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                                : isCurrent
                                  ? `border-indigo-400 bg-gradient-to-br ${theme.gradient} text-white shadow-lg ring-4 ring-indigo-500/20`
                                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" />
                            ) : (
                              String(stepNo).padStart(2, "0")
                            )}
                          </div>
                        </div>

                        {/* Topic card */}
                        <div className="min-w-0 flex-1">{renderTopicCard(topic, theme)}</div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          );
        })()
      ) : viewMode === "grid" ? (
        flatFilteredTopics.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 p-10 text-center">
            <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-amber-400" />
            <p className="text-sm font-medium text-[var(--fg)]">No topics match your filters</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={clearFilters}>
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {flatFilteredTopics.map((topic) => {
              const subj = subjectMap.get(topic.subject_id);
              const phase = subj ? phaseMap.get(subj.phase_id) : undefined;
              return renderTopicCard(topic, getTheme(phase?.phase_number ?? 1));
            })}
          </div>
        )
      ) : (
        <div className="space-y-6">
          {visiblePhases.map((phase) => {
            const theme = getTheme(phase.phase_number);
            const Icon = theme.icon;
            const pSubjects = subjects.filter((s) => s.phase_id === phase.id);
            const pSubjectIds = new Set(pSubjects.map((s) => s.id));
            const allPhaseTopics = topics.filter((t) => pSubjectIds.has(t.subject_id));
            const filteredPhaseTopics = allPhaseTopics.filter(matchesTopic);
            if (hasActiveFilters && filteredPhaseTopics.length === 0) return null;

            const pWeeks = weeks.filter((w) => w.phase_id === phase.id);
            const done = allPhaseTopics.filter((t) => {
              const st = progressMap.get(t.id)?.status;
              return st === "learned" || st === "mastered";
            }).length;
            const mastered = allPhaseTopics.filter(
              (t) => progressMap.get(t.id)?.status === "mastered"
            ).length;
            const pct = allPhaseTopics.length > 0 ? Math.round((done / allPhaseTopics.length) * 100) : 0;
            const isCollapsed = collapsedPhases.has(phase.id);

            return (
              <section
                key={phase.id}
                className={`overflow-hidden rounded-2xl border ${theme.border} bg-[var(--card)] shadow-lg`}
              >
                {/* Colorful gradient top ribbon */}
                <div className={`h-1.5 w-full bg-gradient-to-r ${theme.gradient}`} />

                {/* Phase Header */}
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${theme.gradient} text-white shadow-lg`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-xs font-bold uppercase tracking-wider ${theme.text}`}>
                            Phase {phase.phase_number}
                          </span>
                          <Badge variant="secondary">{phase.subtitle}</Badge>
                          <Badge variant="sky">{phase.estimated_hours}h total</Badge>
                          {mastered > 0 && (
                            <Badge variant="success">
                              <Award className="h-3 w-3" /> {mastered} mastered
                            </Badge>
                          )}
                        </div>
                        <h2 className="mt-1 text-xl font-bold tracking-tight text-[var(--fg)]">
                          {phase.title}
                        </h2>
                        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[var(--fg-muted)]">
                          {phase.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="w-40 space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--fg-muted)]">
                            {done}/{allPhaseTopics.length} done
                          </span>
                          <span className={`font-bold ${theme.text}`}>{pct}%</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                          <div
                            className={`h-full rounded-full ${theme.bar} transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePhaseCollapse(phase.id)}
                        aria-label={isCollapsed ? "Expand phase" : "Collapse phase"}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        {isCollapsed ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronUp className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {!isCollapsed && (
                    <div className="mt-5 space-y-5">
                      {/* Practical Project Banner */}
                      {phase.practical_project && (
                        <div
                          className={`flex items-start gap-2.5 rounded-xl border ${theme.border} ${theme.softBg} px-4 py-3 text-xs`}
                        >
                          <Rocket className={`mt-0.5 h-4 w-4 shrink-0 ${theme.text}`} />
                          <div>
                            <span className={`font-bold ${theme.text}`}>Capstone Project: </span>
                            <span className="text-[var(--fg)]">{phase.practical_project}</span>
                          </div>
                        </div>
                      )}

                      {/* Week-by-Week Roadmap Cards */}
                      {pWeeks.length > 0 && (
                        <div className="grid gap-3 md:grid-cols-2">
                          {pWeeks.map((wk) => {
                            const isActiveWeek = wk.week_number === currentWeek;
                            return (
                              <div
                                key={wk.id}
                                className={`rounded-xl border p-3.5 transition-colors ${
                                  isActiveWeek
                                    ? `${theme.activeBorder} bg-[var(--surface)] ring-1 ring-inset ring-indigo-400/20`
                                    : "border-[var(--border-subtle)] bg-[var(--surface)]/70"
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold text-white bg-gradient-to-r ${theme.gradient}`}
                                    >
                                      Week {wk.week_number}
                                    </span>
                                    {isActiveWeek && (
                                      <Badge variant="success" className="text-[10px]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                        Current Week
                                      </Badge>
                                    )}
                                  </div>
                                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-subtle)]">
                                    <Clock className="h-3 w-3" /> {wk.estimated_hours}h
                                  </span>
                                </div>
                                <div className="mt-1.5 text-sm font-semibold text-[var(--fg)]">
                                  {wk.title}
                                </div>
                                {wk.focus_summary && (
                                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--fg-muted)]">
                                    {wk.focus_summary}
                                  </p>
                                )}
                                {wk.application_milestone && (
                                  <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-300">
                                    <Target className="mt-0.5 h-3 w-3 shrink-0" />
                                    <span>{wk.application_milestone}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Subjects & Topic Cards */}
                      <div className="space-y-5 pt-1">
                        {pSubjects.map((subj) => {
                          const sTopics = filteredPhaseTopics.filter(
                            (t) => t.subject_id === subj.id
                          );
                          if (sTopics.length === 0) return null;
                          const allSTopics = allPhaseTopics.filter((t) => t.subject_id === subj.id);
                          const sDone = allSTopics.filter((t) => {
                            const st = progressMap.get(t.id)?.status;
                            return st === "learned" || st === "mastered";
                          }).length;

                          return (
                            <div key={subj.id} className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-1.5">
                                <div className="flex items-center gap-2">
                                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg)]">
                                    {subj.name}
                                  </h3>
                                  {subj.description && (
                                    <span className="hidden text-[11px] text-[var(--fg-subtle)] sm:inline">
                                      — {subj.description}
                                    </span>
                                  )}
                                </div>
                                <span className={`text-[11px] font-semibold ${theme.text}`}>
                                  {sDone}/{allSTopics.length} completed
                                </span>
                              </div>
                              <div className="grid gap-3 md:grid-cols-2">
                                {sTopics.map((topic) => renderTopicCard(topic, theme))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
