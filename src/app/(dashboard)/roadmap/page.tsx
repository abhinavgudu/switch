import { Suspense } from "react";
import { redirect } from "next/navigation";
import { BookOpen } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import {
  RoadmapExplorer,
  type RoadmapSubtopicSummary,
} from "@/components/roadmap/roadmap-explorer";
import { computePreparationWeek } from "@/lib/services/scheduling";
import { todayIsoDate } from "@/lib/utils";
import type {
  RoadmapPhase,
  RoadmapWeek,
  Subject,
  Technology,
  Topic,
  UserTopicProgress,
} from "@/types/database";

async function RoadmapContent() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [
    profileRes,
    phasesRes,
    weeksRes,
    techRes,
    subjectsRes,
    topicsRes,
    subtopicsRes,
    progressRes,
    subProgressRes,
    resourcesRes,
  ] = await Promise.all([
    supabase.from("profiles").select("prep_start_date").eq("id", user.id).maybeSingle(),
    supabase.from("roadmap_phases").select("*").order("phase_number"),
    supabase.from("roadmap_weeks").select("*").order("week_number"),
    supabase.from("technologies").select("*").order("sort_order"),
    supabase.from("subjects").select("*").order("sort_order"),
    supabase.from("topics").select("*").order("sort_order"),
    supabase.from("subtopics").select("id, topic_id, title, estimated_minutes").order("sort_order"),
    supabase.from("user_topic_progress").select("*").eq("user_id", user.id),
    supabase
      .from("user_subtopic_progress")
      .select("subtopic_id")
      .eq("user_id", user.id)
      .eq("is_completed", true),
    supabase.from("learning_resources").select("topic_id"),
  ]);

  const queryError =
    phasesRes.error || weeksRes.error || subjectsRes.error || topicsRes.error;

  if (queryError) {
    return (
      <div>
        <PageHeader
          title="12-Week Roadmap"
          description="Structured 6-phase software engineering switch syllabus"
        />
        <EmptyState
          icon={<BookOpen className="h-5 w-5 text-rose-400" />}
          title="Failed to load roadmap from Supabase"
          description={`${queryError.message}${queryError.code ? ` (code: ${queryError.code})` : ""}`}
        />
      </div>
    );
  }

  const phaseList = (phasesRes.data ?? []) as RoadmapPhase[];
  if (phaseList.length === 0) {
    return (
      <div>
        <PageHeader
          title="12-Week Roadmap"
          description="Structured 6-phase software engineering switch syllabus"
        />
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Roadmap content not seeded yet"
          description="Run supabase/seed/0001_roadmap_seed.sql in your Supabase SQL Editor to load all 6 phases, 12 weeks, subjects, topics, and subtopics. If already seeded, verify RLS policies allow SELECT for authenticated users on roadmap_phases."
        />
      </div>
    );
  }

  const resourceCounts: Record<string, number> = {};
  for (const r of resourcesRes.data ?? []) {
    if (r.topic_id) {
      resourceCounts[r.topic_id] = (resourceCounts[r.topic_id] ?? 0) + 1;
    }
  }

  const currentWeek = computePreparationWeek(profileRes.data?.prep_start_date, todayIsoDate());

  return (
    <RoadmapExplorer
      phases={phaseList}
      weeks={(weeksRes.data ?? []) as RoadmapWeek[]}
      technologies={(techRes.data ?? []) as Technology[]}
      subjects={(subjectsRes.data ?? []) as Subject[]}
      topics={(topicsRes.data ?? []) as Topic[]}
      subtopics={(subtopicsRes.data ?? []) as RoadmapSubtopicSummary[]}
      topicProgress={(progressRes.data ?? []) as UserTopicProgress[]}
      completedSubtopicIds={(subProgressRes.data ?? []).map((x) => x.subtopic_id)}
      resourceCounts={resourceCounts}
      currentWeek={currentWeek}
    />
  );
}

export default function RoadmapPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-44 animate-pulse rounded-2xl bg-[var(--card)]" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-[var(--card)]" />
            ))}
          </div>
        </div>
      }
    >
      <RoadmapContent />
    </Suspense>
  );
}
