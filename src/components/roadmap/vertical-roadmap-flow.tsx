"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Clock,
  Flame,
  ListChecks,
  MapPin,
  Rocket,
  Sparkles,
} from "lucide-react";
import { Badge, difficultyBadgeVariant } from "@/components/ui/badge";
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

const PHASE_ACCENT_HEX: Record<number, { ring: string; arrow: string; glow: string }> = {
  1: { ring: "#818cf8", arrow: "#6366f1", glow: "rgba(99,102,241,0.35)" },
  2: { ring: "#34d399", arrow: "#10b981", glow: "rgba(16,185,129,0.35)" },
  3: { ring: "#c084fc", arrow: "#a855f7", glow: "rgba(168,85,247,0.35)" },
  4: { ring: "#38bdf8", arrow: "#0ea5e9", glow: "rgba(14,165,233,0.35)" },
  5: { ring: "#fb923c", arrow: "#f97316", glow: "rgba(249,115,22,0.35)" },
  6: { ring: "#fb7185", arrow: "#f43f5e", glow: "rgba(244,63,94,0.35)" },
};

function getPhaseAccent(phaseNumber: number) {
  return PHASE_ACCENT_HEX[((phaseNumber - 1) % 6) + 1] ?? PHASE_ACCENT_HEX[1];
}

function SvgArrowConnector({
  color,
  done,
  label,
}: {
  color: string;
  done?: boolean;
  label?: string;
}) {
  const strokeColor = done ? "#10b981" : color;
  return (
    <div className="relative flex items-center pl-[15px] sm:pl-[19px] py-0.5 select-none" aria-hidden="true">
      <svg
        width="16"
        height="26"
        viewBox="0 0 16 26"
        fill="none"
        className="shrink-0 overflow-visible"
      >
        <line
          x1="8"
          y1="0"
          x2="8"
          y2="20"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={done ? undefined : "3 3"}
          opacity={done ? 0.95 : 0.7}
        />
        <path
          d="M3.5 16.5L8 22L12.5 16.5"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {label && (
        <span className="ml-3 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-300">
          {label}
        </span>
      )}
    </div>
  );
}

function RadioNode({
  status,
  isCurrent,
  accentHex,
  glowHex,
}: {
  status: TopicStatus;
  isCurrent: boolean;
  accentHex: string;
  glowHex: string;
}) {
  const isDone = status === "learned" || status === "mastered";
  const isActive = status === "in_progress" || status === "needs_revision";

  if (isDone) {
    return (
      <div
        className="relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-500 text-slate-950 shadow-[0_0_16px_rgba(16,185,129,0.5)]"
        title="Completed"
      >
        <Check className="h-4 w-4 stroke-[3]" />
      </div>
    );
  }

  if (isCurrent) {
    return (
      <div
        className="relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border-2 bg-[#0b1020]"
        style={{
          borderColor: accentHex,
          boxShadow: `0 0 18px ${glowHex}`,
        }}
        title="Start / Next Step"
      >
        <span
          className="absolute inset-0 rounded-full animate-ping opacity-30"
          style={{ backgroundColor: accentHex }}
        />
        <span
          className="h-3.5 w-3.5 rounded-full shadow-inner"
          style={{ backgroundColor: accentHex }}
        />
      </div>
    );
  }

  if (isActive) {
    return (
      <div
        className="relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/15"
        title={status === "needs_revision" ? "Needs Revision" : "In Progress"}
      >
        <span className="h-3 w-3 rounded-full bg-amber-400" />
      </div>
    );
  }

  // Classic crisp radio-button node for upcoming steps
  return (
    <div
      className="relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border-2 bg-[#0d1326] transition-transform group-hover:scale-110"
      style={{ borderColor: accentHex }}
      title="Upcoming step"
    >
      <span
        className="h-2.5 w-2.5 rounded-full opacity-40 transition-opacity group-hover:opacity-90"
        style={{ backgroundColor: accentHex }}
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

  // Unique phases present in filtered steps for quick jump strip
  const visiblePhasesOrdered = React.useMemo(() => {
    const seen = new Set<string>();
    const list: RoadmapPhase[] = [];
    for (const t of steps) {
      const subj = subjectMap.get(t.subject_id);
      const p = subj ? phaseMap.get(subj.phase_id) : undefined;
      if (p && !seen.has(p.id)) {
        seen.add(p.id);
        list.push(p);
      }
    }
    return list;
  }, [steps, subjectMap, phaseMap]);

  return (
    <div className="rounded-2xl border border-indigo-500/20 bg-gradient-to-b from-[#0f162c] via-[#0b1021] to-[#0d1326] p-4 shadow-2xl sm:p-6">
      {/* Top Action & Quick-Jump Strip */}
      <div className="mb-5 flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
              <Sparkles className="h-3 w-3" /> Interactive Skill Path
            </span>
            <span className="text-[11px] text-slate-400">
              {steps.length} of {totalStepsCount} milestones
            </span>
          </div>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-white">
            Your Step-by-Step Switch Roadmap
          </h2>
        </div>

        {firstPendingStepId && (
          <Link
            href={`/roadmap/${firstPendingStepId}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 transition-transform hover:scale-[1.02] sm:w-auto"
          >
            <MapPin className="h-3.5 w-3.5" />
            Resume Step {String(stepNumberMap.get(firstPendingStepId) ?? 1).padStart(2, "0")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* Phase Mini-Map Strip with Arrows */}
      {visiblePhasesOrdered.length > 1 && (
        <div className="mb-6 flex items-center gap-1.5 overflow-x-auto pb-1">
          {visiblePhasesOrdered.map((p, i) => {
            const theme = getTheme(p.phase_number);
            const accent = getPhaseAccent(p.phase_number);
            return (
              <React.Fragment key={p.id}>
                <a
                  href={`#roadmap-phase-${p.phase_number}`}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border ${theme.border} ${theme.softBg} px-3 py-1 text-[11px] font-semibold ${theme.text} transition-all hover:brightness-125`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: accent.ring }}
                  />
                  P{p.phase_number}: {p.title.split(" ")[0]}
                </a>
                {i < visiblePhasesOrdered.length - 1 && (
                  <ArrowRight className="h-3 w-3 shrink-0 text-slate-500" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* START NODE */}
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border-2 border-emerald-400 bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.45)]">
            <Rocket className="h-5 w-5" />
          </div>
          <div className="flex-1 rounded-xl border border-emerald-400/40 bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-transparent px-4 py-2.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
              Start Here · Day 1
            </div>
            <div className="text-sm font-bold text-white">
              Begin Your Switch Journey — Follow the Radio Nodes Down
            </div>
          </div>
        </div>

        <SvgArrowConnector color="#34d399" done label="Step 01" />

        {/* VERTICAL RADIO-NODE ROADMAP */}
        {steps.map((topic, idx) => {
          const subj = subjectMap.get(topic.subject_id);
          const phase = subj ? phaseMap.get(subj.phase_id) : undefined;
          const week = topic.week_id ? weekMap.get(topic.week_id) : undefined;
          const tech = subj?.technology_id ? techMap.get(subj.technology_id) : undefined;
          const phaseNum = phase?.phase_number ?? 1;
          const theme = getTheme(phaseNum);
          const accent = getPhaseAccent(phaseNum);
          const PhaseIcon = theme.icon;

          const stepNo = stepNumberMap.get(topic.id) ?? idx + 1;
          const prog = progressMap.get(topic.id);
          const status: TopicStatus = prog?.status ?? "not_started";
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
          const crossesPhase = Boolean(nextPhase && phase && nextPhase.id !== phase.id);

          return (
            <React.Fragment key={topic.id}>
              {/* PHASE CHAPTER GATE */}
              {showPhaseBanner && phase && (
                <>
                  <div
                    id={`roadmap-phase-${phase.phase_number}`}
                    className={`my-1 rounded-2xl border ${theme.activeBorder} bg-gradient-to-r from-[#141c38] via-[#11172f] to-[#0f162c] p-3.5 shadow-lg ${theme.glow}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${theme.gradient} text-white shadow-md`}
                        >
                          <PhaseIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-md bg-gradient-to-r ${theme.gradient} px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white`}
                            >
                              Phase {phase.phase_number}
                            </span>
                            <span className="text-[11px] font-medium text-slate-300">
                              Weeks {phase.start_week}–{phase.end_week} · {phase.estimated_hours}h
                            </span>
                          </div>
                          <h3 className="mt-0.5 text-sm font-bold text-white sm:text-base">
                            {phase.title}
                          </h3>
                        </div>
                      </div>

                      {phaseCounts && (
                        <div className="flex items-center gap-2.5">
                          <span className={`text-xs font-bold ${theme.text}`}>
                            {phaseCounts.done}/{phaseCounts.total} ({phasePct}%)
                          </span>
                          <div className="h-2 w-16 overflow-hidden rounded-full bg-white/10">
                            <div
                              className={`h-full rounded-full ${theme.bar}`}
                              style={{ width: `${phasePct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <SvgArrowConnector color={accent.arrow} />
                </>
              )}

              {/* WEEK SUB-MARKER */}
              {showWeekBanner && week && (
                <div className="mb-1.5 ml-11 sm:ml-13 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md border ${theme.border} ${theme.softBg} px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${theme.text}`}
                  >
                    Week {week.week_number}: {week.title}
                  </span>
                  {week.week_number === currentWeek && (
                    <Badge variant="success" className="text-[10px]">
                      Active Week
                    </Badge>
                  )}
                </div>
              )}

              {/* RADIO-BUTTON TOPIC NODE */}
              <div className="group flex items-start gap-3 sm:gap-4">
                <div className="pt-2.5">
                  <RadioNode
                    status={status}
                    isCurrent={isCurrent}
                    accentHex={accent.ring}
                    glowHex={accent.glow}
                  />
                </div>

                <div
                  className={`min-w-0 flex-1 rounded-xl border px-3.5 py-3 transition-all duration-200 sm:px-4 ${
                    isCurrent
                      ? `${theme.activeBorder} bg-gradient-to-r from-indigo-500/15 via-[#131b35] to-[#11172d] shadow-lg ${theme.glow}`
                      : isDone
                        ? "border-emerald-500/35 bg-emerald-950/15 hover:border-emerald-400/60"
                        : "border-white/10 bg-[#121931]/90 hover:border-indigo-400/40 hover:bg-[#161f3d]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                          isDone
                            ? "bg-emerald-500/20 text-emerald-300"
                            : isCurrent
                              ? `bg-gradient-to-r ${theme.gradient} text-white`
                              : "bg-white/5 text-slate-300"
                        }`}
                      >
                        #{String(stepNo).padStart(2, "0")}
                      </span>

                      <Link
                        href={`/roadmap/${topic.id}`}
                        className="break-words text-sm font-bold text-white hover:text-indigo-300 hover:underline sm:text-[15px]"
                      >
                        {topic.title}
                      </Link>

                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                          <Flame className="h-2.5 w-2.5" /> Start Next
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {subs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(topic.id)}
                          aria-label="Toggle subtopics"
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          <ListChecks className="h-3 w-3 text-sky-400" />
                          <span>
                            {doneSubs}/{subs.length}
                          </span>
                          <ChevronDown
                            className={`h-3 w-3 transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      )}
                      <Link
                        href={`/roadmap/${topic.id}`}
                        className={`inline-flex items-center gap-1 rounded-lg bg-gradient-to-r ${theme.gradient} px-2.5 py-1 text-[11px] font-bold text-white shadow-sm transition-opacity hover:opacity-90`}
                      >
                        Study <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  {/* Compact Meta Row */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    {tech && (
                      <span className={`font-semibold ${theme.text}`}>{tech.name}</span>
                    )}
                    {subj && <span className="text-slate-500">· {subj.name}</span>}
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      · <Clock className="h-3 w-3" /> {formatMinutes(topic.estimated_minutes)}
                    </span>
                    <Badge
                      variant={difficultyBadgeVariant(topic.difficulty)}
                      className="text-[10px]"
                    >
                      {topic.difficulty}
                    </Badge>
                    {subs.length > 0 && (
                      <span className="ml-auto text-[10px] font-semibold text-slate-400">
                        {subPct}% done
                      </span>
                    )}
                  </div>

                  {/* Expandable Radio-Subtopic Checklist */}
                  {isExpanded && subs.length > 0 && (
                    <div className="mt-3 rounded-lg border border-white/10 bg-[#090e1c]/80 p-3">
                      <p className="mb-2 text-xs leading-relaxed text-slate-300">
                        {topic.overview}
                      </p>
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {subs.map((s) => {
                          const subDone = completedSubSet.has(s.id);
                          return (
                            <div
                              key={s.id}
                              className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px] ${
                                subDone
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                  : "border-white/5 bg-white/[0.03] text-slate-300"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                                    subDone
                                      ? "border-emerald-400 bg-emerald-400 text-slate-950"
                                      : "border-slate-500"
                                  }`}
                                >
                                  {subDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                                </span>
                                <span className={`truncate ${subDone ? "line-through opacity-80" : ""}`}>
                                  {s.title}
                                </span>
                              </span>
                              <span className="shrink-0 text-[10px] text-slate-500">
                                {s.estimated_minutes}m
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* SVG ARROW TO NEXT NODE */}
              {idx < steps.length - 1 && (
                <SvgArrowConnector
                  color={accent.arrow}
                  done={isDone}
                  label={
                    crossesPhase && nextPhase
                      ? `Unlock Phase ${nextPhase.phase_number}`
                      : undefined
                  }
                />
              )}
            </React.Fragment>
          );
        })}

        {/* GOAL NODE */}
        <SvgArrowConnector color="#fb7185" />
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border-2 border-amber-400 bg-gradient-to-br from-amber-400 to-rose-500 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.4)]">
            <Award className="h-5 w-5" />
          </div>
          <div className="flex-1 rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-transparent px-4 py-2.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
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
