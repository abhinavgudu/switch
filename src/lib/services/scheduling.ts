import type { Priority, StudyTask, Topic, WorkSchedule } from "@/types/database";

export interface GeneratedTaskDraft {
  title: string;
  description: string;
  expected_outcome: string;
  task_type: StudyTask["task_type"];
  scheduled_date: string;
  start_time: string | null;
  end_time: string | null;
  estimated_minutes: number;
  priority: Priority;
  difficulty: StudyTask["difficulty"];
  topic_id: string | null;
}

export interface PlanGenerationInput {
  date: string; // YYYY-MM-DD
  schedule: WorkSchedule | null;
  isPaused: boolean;
  maxTasks: number;
  pendingTopics: Topic[];
  dueRevisions: Array<{ id: string; title: string; priority: Priority; entity_id: string; entity_type: string }>;
  existingTasksMinutes: number;
}

const PRIORITY_WEIGHT: Record<Priority, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Generates realistic, non-overloading daily study tasks based on work schedule,
 * overdue revisions, and roadmap priority sequence.
 */
export function generateDailyPlanTasks(input: PlanGenerationInput): GeneratedTaskDraft[] {
  if (input.isPaused) return [];
  if (input.schedule && (!input.schedule.is_study_day || input.schedule.target_study_minutes <= 0)) {
    return [];
  }

  const budget = Math.max(0, (input.schedule?.target_study_minutes ?? 120) - input.existingTasksMinutes);
  if (budget < 15) return [];

  const slots = input.schedule?.preferred_slots ?? [];
  const drafts: GeneratedTaskDraft[] = [];
  let remaining = budget;
  let slotIdx = 0;

  const takeSlot = (desiredMinutes: number) => {
    const slot = slots[slotIdx];
    slotIdx += 1;
    if (!slot) {
      return { start: null, end: null, minutes: Math.min(desiredMinutes, remaining) };
    }
    const slotLen = Math.max(15, parseMinutes(slot.end) - parseMinutes(slot.start));
    return {
      start: slot.start,
      end: slot.end,
      minutes: Math.min(slotLen, remaining),
    };
  };

  // 1. Prioritize overdue/due revisions first (light slot, max 1 revision block)
  const topRevision = [...input.dueRevisions].sort(
    (a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]
  )[0];
  if (topRevision && remaining >= 20 && drafts.length < input.maxTasks) {
    const allocation = takeSlot(25);
    if (allocation.minutes >= 15) {
      drafts.push({
        title: `Revise: ${topRevision.title}`,
        description: "Spaced-repetition review from your Revision Center queue.",
        expected_outcome: "Recall key concepts without notes and update confidence rating.",
        task_type: "revision",
        scheduled_date: input.date,
        start_time: allocation.start,
        end_time: allocation.end,
        estimated_minutes: allocation.minutes,
        priority: topRevision.priority,
        difficulty: "medium",
        topic_id: topRevision.entity_type === "topic" ? topRevision.entity_id : null,
      });
      remaining -= allocation.minutes;
    }
  }

  // 2. Schedule roadmap topics respecting daily workload budget
  const orderedTopics = [...input.pendingTopics].sort(
    (a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] || a.sort_order - b.sort_order
  );

  for (const topic of orderedTopics) {
    if (drafts.length >= input.maxTasks || remaining < 20) break;
    const isDsa = topic.slug.startsWith("dsa-");
    const desired = Math.min(topic.estimated_minutes, isDsa ? 60 : 75);
    const allocation = takeSlot(desired);
    if (allocation.minutes < 20) break;

    drafts.push({
      title: topic.title,
      description: topic.overview,
      expected_outcome: topic.learning_objectives[0] ?? "Complete core subtopics and log confidence.",
      task_type: isDsa ? "dsa" : "study",
      scheduled_date: input.date,
      start_time: allocation.start,
      end_time: allocation.end,
      estimated_minutes: allocation.minutes,
      priority: topic.priority,
      difficulty: topic.difficulty,
      topic_id: topic.id,
    });
    remaining -= allocation.minutes;
  }

  return drafts;
}

/**
 * Computes consecutive study streak from distinct ISO date strings with completed tasks/sessions.
 */
export function computeStudyStreak(completedDates: string[], referenceDate: string): number {
  const dateSet = new Set(completedDates.map((d) => d.slice(0, 10)));
  let streak = 0;
  const cursor = new Date(`${referenceDate}T12:00:00Z`);

  // Allow streak to continue if user hasn't finished today yet but completed yesterday
  if (!dateSet.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  while (dateSet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

/**
 * Current preparation week (1..12) from user's prep_start_date.
 */
export function computePreparationWeek(prepStartDate: string | null | undefined, today: string): number {
  if (!prepStartDate) return 1;
  const start = new Date(`${prepStartDate.slice(0, 10)}T00:00:00Z`).getTime();
  const now = new Date(`${today.slice(0, 10)}T00:00:00Z`).getTime();
  const diffDays = Math.floor((now - start) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 1;
  return Math.min(12, Math.floor(diffDays / 7) + 1);
}

/**
 * Suggests a safe reschedule date without exceeding a daily capacity threshold.
 */
export function suggestRescheduleDate(
  taskMinutes: number,
  fromDate: string,
  bookedMinutesByDate: Record<string, number>,
  dailyCapMinutes = 180,
  searchDays = 7
): string {
  const base = new Date(`${fromDate.slice(0, 10)}T12:00:00Z`);
  for (let i = 1; i <= searchDays; i++) {
    const candidate = new Date(base);
    candidate.setUTCDate(base.getUTCDate() + i);
    const iso = candidate.toISOString().slice(0, 10);
    const booked = bookedMinutesByDate[iso] ?? 0;
    if (booked + taskMinutes <= dailyCapMinutes) {
      return iso;
    }
  }
  const fallback = new Date(base);
  fallback.setUTCDate(base.getUTCDate() + 1);
  return fallback.toISOString().slice(0, 10);
}
