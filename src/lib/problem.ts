import { diffDays, toDayKey, type DayKey, type DaySettings } from "./day";
import { reviewStatus, type ReviewAttempt, type ReviewStatus } from "./review";

export type ProblemAttempt = ReviewAttempt & { durationMinutes: number | null };

export type ProblemSummary = {
  attempts: number;
  soloAttempts: number;
  /** null when never attempted. */
  firstDay: DayKey | null;
  lastDay: DayKey | null;
  /** Fastest independent solve; null if never solved alone with a time logged. */
  bestSoloMinutes: number | null;
  /** null = not in the review cycle (never attempted, or last solved alone). */
  review: (ReviewStatus & { overdueDays: number }) | null;
};

/** What the problem page shows about one problem, from the user's attempts at it. */
export function summarizeProblem(
  attempts: readonly ProblemAttempt[],
  today: DayKey,
  settings: DaySettings,
): ProblemSummary {
  const days = attempts.map((a) => toDayKey(a.attemptedAt, settings)).sort();
  const soloMinutes = attempts
    .filter((a) => a.result === "solo" && a.durationMinutes !== null)
    .map((a) => a.durationMinutes!);
  const review = reviewStatus(attempts, settings);

  return {
    attempts: attempts.length,
    soloAttempts: attempts.filter((a) => a.result === "solo").length,
    firstDay: days[0] ?? null,
    lastDay: days.at(-1) ?? null,
    bestSoloMinutes: soloMinutes.length ? Math.min(...soloMinutes) : null,
    // Negative overdueDays = due in the future.
    review: review && { ...review, overdueDays: diffDays(review.dueDay, today) },
  };
}
