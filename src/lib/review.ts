import type { Attempt } from "@/db/schema";
import { addDays, diffDays, toDayKey, type DayKey, type DaySettings } from "./day";

export type AttemptResult = Attempt["result"];

/**
 * Days until a problem comes back for review, by the result of its latest attempt.
 * null = solved independently, so it leaves the review queue.
 * Intervals are deliberately fixed (they do not grow with each review); decided 2026-11-24.
 */
export const REVIEW_INTERVAL_DAYS: Record<AttemptResult, number | null> = {
  solo: null,
  hint: 3,
  solution: 1,
};

/** The day a problem is due again after an attempt on `attemptDay`, or null if it is not reviewed. */
export function nextReviewDay(result: AttemptResult, attemptDay: DayKey): DayKey | null {
  const interval = REVIEW_INTERVAL_DAYS[result];
  return interval === null ? null : addDays(attemptDay, interval);
}

export type ReviewAttempt = Pick<Attempt, "problemId" | "attemptedAt" | "result">;

export type ReviewItem = {
  problemId: number;
  dueDay: DayKey;
  /** 0 when due today. */
  overdueDays: number;
  /** Which review the next attempt will be: 1 for the first review, 2 for the second, … */
  reviewNumber: number;
  lastResult: AttemptResult;
  lastAttemptDay: DayKey;
};

export type ReviewStatus = Omit<ReviewItem, "problemId" | "overdueDays">;

/**
 * Where one problem stands in the review cycle, from that problem's attempts (any order).
 * null = never attempted, or the latest attempt was solved independently.
 * Only the latest attempt decides; earlier attempts only count towards reviewNumber.
 */
export function reviewStatus(
  attempts: readonly ReviewAttempt[],
  settings: DaySettings,
): ReviewStatus | null {
  if (attempts.length === 0) return null;
  const list = [...attempts].sort((a, b) => a.attemptedAt.getTime() - b.attemptedAt.getTime());
  const last = list[list.length - 1];
  const lastAttemptDay = toDayKey(last.attemptedAt, settings);
  const dueDay = nextReviewDay(last.result, lastAttemptDay);
  if (dueDay === null) return null;

  // Attempts since the problem first needed help are the reviews done so far.
  const firstMiss = list.findIndex((a) => a.result !== "solo");
  return { dueDay, reviewNumber: list.length - firstMiss, lastResult: last.result, lastAttemptDay };
}

/** Problems due for review on or before `today`, most overdue first. */
export function reviewQueue(
  attempts: readonly ReviewAttempt[],
  today: DayKey,
  settings: DaySettings,
): ReviewItem[] {
  const byProblem = new Map<number, ReviewAttempt[]>();
  for (const a of attempts) {
    const list = byProblem.get(a.problemId);
    if (list) list.push(a);
    else byProblem.set(a.problemId, [a]);
  }

  const items: ReviewItem[] = [];
  for (const [problemId, list] of byProblem) {
    const status = reviewStatus(list, settings);
    if (!status || status.dueDay > today) continue;
    items.push({
      problemId,
      dueDay: status.dueDay,
      overdueDays: diffDays(status.dueDay, today),
      reviewNumber: status.reviewNumber,
      lastResult: status.lastResult,
      lastAttemptDay: status.lastAttemptDay,
    });
  }

  return items.sort((a, b) => a.dueDay.localeCompare(b.dueDay) || a.problemId - b.problemId);
}
