import { describe, expect, it } from "vitest";
import {
  computePreparationWeek,
  computeStudyStreak,
  generateDailyPlanTasks,
  suggestRescheduleDate,
} from "./scheduling";
import { calculateNextRevision } from "./spaced-repetition";
import { calculateTopicMastery } from "./mastery";
import { calculateReadinessScore } from "./readiness";
import { loginSchema, studyTaskSchema, userAnswerSchema } from "../validations";
import type { Topic, WorkSchedule } from "@/types/database";

const mockTopic = (overrides: Partial<Topic> = {}): Topic => ({
  id: "00000000-0000-4000-8000-000000000001",
  subject_id: "00000000-0000-4000-8000-000000000010",
  week_id: null,
  slug: "java-collections-internals",
  title: "Collections Internals",
  overview: "HashMap and ConcurrentHashMap internals",
  learning_objectives: ["Explain HashMap.put()"],
  detailed_explanation: null,
  code_example: null,
  code_language: null,
  practical_exercises: [],
  common_mistakes: [],
  prerequisites: [],
  estimated_minutes: 60,
  difficulty: "hard",
  priority: "critical",
  sort_order: 1,
  content_status: "core",
  ...overrides,
});

const mockSchedule: WorkSchedule = {
  id: "s1",
  user_id: "u1",
  day_of_week: 1,
  day_mode: "wfo",
  is_study_day: true,
  wake_up_time: "07:00",
  ready_time: "10:00",
  office_start_time: "11:30",
  office_end_time: "20:30",
  commute_minutes: 45,
  target_study_minutes: 140,
  preferred_slots: [
    { start: "07:20", end: "08:20", focus: "DSA" },
    { start: "08:35", end: "09:35", focus: "Main Subject" },
    { start: "09:35", end: "09:55", focus: "Revision" },
  ],
  unavailable_slots: [],
};

describe("Scheduling Engine", () => {
  it("generates zero tasks when preparation is paused", () => {
    const tasks = generateDailyPlanTasks({
      date: "2026-12-28",
      schedule: mockSchedule,
      isPaused: true,
      maxTasks: 5,
      pendingTopics: [mockTopic()],
      dueRevisions: [],
      existingTasksMinutes: 0,
    });
    expect(tasks).toEqual([]);
  });

  it("prioritizes overdue revision then high-priority topics within daily budget", () => {
    const tasks = generateDailyPlanTasks({
      date: "2026-12-28",
      schedule: mockSchedule,
      isPaused: false,
      maxTasks: 5,
      pendingTopics: [
        mockTopic({ id: "t1", title: "Low Topic", priority: "low", sort_order: 2 }),
        mockTopic({ id: "t2", title: "Critical DSA", slug: "dsa-arrays", priority: "critical", sort_order: 1 }),
      ],
      dueRevisions: [
        { id: "r1", title: "HashMap Internals", priority: "high", entity_id: "e1", entity_type: "topic" },
      ],
      existingTasksMinutes: 0,
    });
    expect(tasks.length).toBeGreaterThanOrEqual(2);
    expect(tasks[0].task_type).toBe("revision");
    expect(tasks[1].task_type).toBe("dsa");
    const total = tasks.reduce((s, t) => s + t.estimated_minutes, 0);
    expect(total).toBeLessThanOrEqual(140);
  });

  it("computes consecutive study streak allowing unfinished today", () => {
    expect(computeStudyStreak(["2026-12-24", "2026-12-25"], "2026-12-26")).toBe(2);
    expect(computeStudyStreak(["2026-12-24", "2026-12-26"], "2026-12-26")).toBe(1);
    expect(computeStudyStreak([], "2026-12-26")).toBe(0);
  });

  it("clamps preparation week between 1 and 12", () => {
    expect(computePreparationWeek("2026-12-26", "2026-12-26")).toBe(1);
    expect(computePreparationWeek("2026-12-01", "2026-12-15")).toBe(3);
    expect(computePreparationWeek("2025-01-01", "2026-12-26")).toBe(12);
  });

  it("suggests reschedule date without overloading capped day", () => {
    const next = suggestRescheduleDate(
      60,
      "2026-12-26",
      { "2026-12-27": 150, "2026-12-28": 60 },
      180
    );
    expect(next).toBe("2026-12-28");
  });
});

describe("Spaced Repetition Engine", () => {
  it("resets interval on forgot or confidence <= 1", () => {
    const res = calculateNextRevision(3, "forgot", 1, [1, 3, 7, 14, 30], "2026-12-26");
    expect(res.nextIntervalStep).toBe(0);
    expect(res.intervalDays).toBe(1);
    expect(res.nextRevisionDate).toBe("2026-12-27");
  });

  it("advances interval on good/easy ratings", () => {
    const good = calculateNextRevision(1, "good", 4, [1, 3, 7, 14, 30], "2026-12-26");
    expect(good.nextIntervalStep).toBe(2);
    expect(good.intervalDays).toBe(7);

    const easy = calculateNextRevision(1, "easy", 5, [1, 3, 7, 14, 30], "2026-12-26");
    expect(easy.nextIntervalStep).toBe(3);
    expect(easy.intervalDays).toBe(14);
  });
});

describe("Topic Mastery Calculator", () => {
  it("never marks a topic mastered from checklist completion alone", () => {
    const res = calculateTopicMastery({
      subtopicsCompleted: 5,
      subtopicsTotal: 5,
      confidenceRating: 5,
      testAccuracyPercent: null,
    });
    expect(res.status).not.toBe("mastered");
    expect(res.status).toBe("learned");
  });

  it("marks topic mastered with checklist >= 80%, confidence >= 4, and test >= 80%", () => {
    const res = calculateTopicMastery({
      subtopicsCompleted: 4,
      subtopicsTotal: 5,
      confidenceRating: 4,
      testAccuracyPercent: 85,
    });
    expect(res.status).toBe("mastered");
  });

  it("flags topic needs_revision when test accuracy is low", () => {
    const res = calculateTopicMastery({
      subtopicsCompleted: 5,
      subtopicsTotal: 5,
      confidenceRating: 4,
      testAccuracyPercent: 40,
    });
    expect(res.status).toBe("needs_revision");
  });
});

describe("Readiness Score Calculator", () => {
  it("returns 0 and 0% completeness when no data exists (no inflation)", () => {
    const res = calculateReadinessScore({
      syllabusPercent: null,
      dsaPercent: null,
      questionsPercent: null,
      systemDesignPercent: null,
      mocksPercent: null,
      revisionPercent: null,
    });
    expect(res.overallScore).toBe(0);
    expect(res.dataCompletenessPercent).toBe(0);
  });

  it("weights populated dimensions transparently", () => {
    const res = calculateReadinessScore({
      syllabusPercent: 80,
      dsaPercent: 50,
      questionsPercent: 100,
      systemDesignPercent: null,
      mocksPercent: null,
      revisionPercent: null,
    });
    // 80*0.25 + 50*0.20 + 100*0.15 = 20 + 10 + 15 = 45
    expect(res.overallScore).toBe(45);
    expect(res.dataCompletenessPercent).toBe(60);
  });
});

describe("Zod Validations", () => {
  it("rejects invalid login and malformed task dates", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "123" }).success).toBe(false);
    expect(
      studyTaskSchema.safeParse({
        title: "Study",
        task_type: "study",
        scheduled_date: "26-12-2026",
        estimated_minutes: 30,
        priority: "high",
        difficulty: "medium",
      }).success
    ).toBe(false);
  });

  it("accepts valid private answer payloads", () => {
    expect(
      userAnswerSchema.safeParse({
        question_id: "00000000-0000-4000-8000-000000000001",
        answer_text: "My explanation",
        confidence_rating: 4,
      }).success
    ).toBe(true);
  });
});
