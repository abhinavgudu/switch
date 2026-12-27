import type { ReadinessWeights } from "@/types/database";

export const DEFAULT_READINESS_WEIGHTS: ReadinessWeights = {
  syllabus: 25,
  dsa: 20,
  questions: 15,
  system_design: 15,
  mocks: 15,
  revision: 10,
};

export interface ReadinessMetrics {
  syllabusPercent: number | null;
  dsaPercent: number | null;
  questionsPercent: number | null;
  systemDesignPercent: number | null;
  mocksPercent: number | null;
  revisionPercent: number | null;
}

export interface ReadinessBreakdownItem {
  key: keyof ReadinessWeights;
  label: string;
  weight: number;
  score: number | null;
  contribution: number;
}

export interface ReadinessResult {
  overallScore: number; // 0–100 (missing data contributes 0 — never inflated!)
  dataCompletenessPercent: number;
  breakdown: ReadinessBreakdownItem[];
  disclaimer: string;
}

const LABELS: Record<keyof ReadinessWeights, string> = {
  syllabus: "Syllabus Mastery",
  dsa: "DSA Practice",
  questions: "Technical Questions",
  system_design: "System Design",
  mocks: "Mock Interviews",
  revision: "Revision Consistency",
};

/**
 * Transparent interview readiness calculator.
 * Missing dimensions count as 0 (never inflated) so the score stays honest.
 */
export function calculateReadinessScore(
  metrics: ReadinessMetrics,
  weights: ReadinessWeights = DEFAULT_READINESS_WEIGHTS
): ReadinessResult {
  const mapping: Record<keyof ReadinessWeights, number | null> = {
    syllabus: metrics.syllabusPercent,
    dsa: metrics.dsaPercent,
    questions: metrics.questionsPercent,
    system_design: metrics.systemDesignPercent,
    mocks: metrics.mocksPercent,
    revision: metrics.revisionPercent,
  };

  const totalWeight = Object.values(weights).reduce((sum, w) => sum + Math.max(0, w), 0) || 100;
  let weightedSum = 0;
  let populatedWeight = 0;

  const breakdown: ReadinessBreakdownItem[] = (Object.keys(LABELS) as Array<keyof ReadinessWeights>).map(
    (key) => {
      const weight = Math.max(0, weights[key] ?? 0);
      const raw = mapping[key];
      const clamped = raw === null ? null : Math.min(100, Math.max(0, Math.round(raw)));
      const normalizedWeight = weight / totalWeight;
      const contribution = clamped === null ? 0 : clamped * normalizedWeight;

      weightedSum += contribution;
      if (clamped !== null) populatedWeight += weight;

      return {
        key,
        label: LABELS[key],
        weight,
        score: clamped,
        contribution: Math.round(contribution * 10) / 10,
      };
    }
  );

  return {
    overallScore: Math.round(weightedSum),
    dataCompletenessPercent: Math.round((populatedWeight / totalWeight) * 100),
    breakdown,
    disclaimer:
      "This score is a transparent self-preparation indicator computed strictly from your logged activity. It does not guarantee interview outcomes.",
  };
}
