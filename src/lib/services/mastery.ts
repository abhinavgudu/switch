import type { TopicStatus } from "@/types/database";

export interface MasteryInput {
  subtopicsCompleted: number;
  subtopicsTotal: number;
  confidenceRating: number | null; // 1–5
  testAccuracyPercent: number | null; // 0–100
  revisionCount?: number;
}

export interface MasteryResult {
  score: number; // 0–100
  status: TopicStatus;
  explanation: string;
}

/**
 * Calculates honest topic mastery. A topic is NEVER marked 'mastered'
 * purely by checking boxes — it requires strong confidence AND verified
 * assessment performance.
 */
export function calculateTopicMastery(input: MasteryInput): MasteryResult {
  const checklistRatio =
    input.subtopicsTotal > 0 ? Math.min(1, input.subtopicsCompleted / input.subtopicsTotal) : 0;
  const checklistScore = checklistRatio * 40; // max 40 pts
  const confidenceScore = input.confidenceRating ? (input.confidenceRating / 5) * 25 : 0; // max 25 pts
  const assessmentScore =
    input.testAccuracyPercent !== null ? Math.min(100, Math.max(0, input.testAccuracyPercent)) * 0.35 : 0; // max 35 pts

  const total = Math.round(checklistScore + confidenceScore + assessmentScore);

  let status: TopicStatus = "not_started";
  let explanation = "Start studying subtopics to build progress.";

  if (total === 0 && input.subtopicsCompleted === 0 && !input.confidenceRating) {
    status = "not_started";
  } else if (input.testAccuracyPercent !== null && input.testAccuracyPercent < 55) {
    status = "needs_revision";
    explanation = "Low assessment accuracy — prioritized for revision.";
  } else if (input.confidenceRating !== null && input.confidenceRating <= 2) {
    status = "needs_revision";
    explanation = "Low self-assessed confidence — revisit concepts and practice questions.";
  } else if (
    input.testAccuracyPercent !== null &&
    input.testAccuracyPercent >= 80 &&
    (input.confidenceRating ?? 0) >= 4 &&
    checklistRatio >= 0.8
  ) {
    status = "mastered";
    explanation = "Verified mastery: high checklist completion, confidence >= 4, and test score >= 80%.";
  } else if (checklistRatio >= 0.8 || (input.confidenceRating ?? 0) >= 3) {
    status = "learned";
    explanation = "Core concepts covered. Pass a knowledge test (>= 80%) with confidence >= 4 to master.";
  } else {
    status = "in_progress";
    explanation = "Actively progressing through subtopics.";
  }

  return { score: Math.min(100, Math.max(0, total)), status, explanation };
}
