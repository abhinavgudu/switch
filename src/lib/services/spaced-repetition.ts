export type ReviewOutcome = "forgot" | "hard" | "good" | "easy";

export const DEFAULT_REVISION_INTERVALS = [1, 3, 7, 14, 30];

export interface SpacedRepetitionResult {
  nextIntervalStep: number;
  intervalDays: number;
  nextRevisionDate: string; // YYYY-MM-DD
}

/**
 * Configurable spaced-repetition scheduler adjusted by outcome and confidence (1–5).
 */
export function calculateNextRevision(
  currentStep: number,
  outcome: ReviewOutcome,
  confidenceRating: number,
  intervals: number[] = DEFAULT_REVISION_INTERVALS,
  fromDateIso: string = new Date().toISOString().slice(0, 10)
): SpacedRepetitionResult {
  const safeIntervals = intervals.length > 0 ? intervals : DEFAULT_REVISION_INTERVALS;
  const maxStep = safeIntervals.length - 1;
  let nextStep = Math.max(0, Math.min(currentStep, maxStep));

  if (outcome === "forgot" || confidenceRating <= 1) {
    nextStep = 0;
  } else if (outcome === "hard" || confidenceRating === 2) {
    nextStep = Math.max(0, nextStep - 1);
  } else if (outcome === "good") {
    nextStep = Math.min(maxStep, nextStep + 1);
  } else if (outcome === "easy" && confidenceRating >= 4) {
    nextStep = Math.min(maxStep, nextStep + 2);
  } else {
    nextStep = Math.min(maxStep, nextStep + 1);
  }

  const intervalDays = safeIntervals[nextStep] ?? 1;
  const base = new Date(`${fromDateIso.slice(0, 10)}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + intervalDays);

  return {
    nextIntervalStep: nextStep,
    intervalDays,
    nextRevisionDate: base.toISOString().slice(0, 10),
  };
}
