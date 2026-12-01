import { z } from "zod";
import { attemptDto, attemptResult, dayKey } from "./attempts";
import { problemDto } from "./problems";

/** Path param of /api/problems/:id. */
export const problemIdParam = z.coerce.number().int().positive().max(2_147_483_647);

/** GET /api/problems/:id — one problem and the current user's history with it. */
export const problemDetailResponse = z.object({
  problem: problemDto,
  /** The user's current day, to compare review days against. */
  today: dayKey,
  /** All of the user's attempts at this problem, newest first. */
  attempts: z.array(attemptDto),
  stats: z.object({
    attempts: z.number().int(),
    soloAttempts: z.number().int(),
    firstDay: dayKey.nullable(),
    lastDay: dayKey.nullable(),
    /** Fastest independent solve in minutes; null if none was timed. */
    bestSoloMinutes: z.number().int().nullable(),
  }),
  /** null = not in the review cycle: never attempted, or last solved independently. */
  review: z
    .object({
      dueDay: dayKey,
      /** Days past dueDay; 0 = due today, negative = due later. */
      overdueDays: z.number().int(),
      /** Which review the next attempt will be (1 = first review). */
      reviewNumber: z.number().int(),
      lastResult: attemptResult,
      lastAttemptDay: dayKey,
    })
    .nullable(),
});
export type ProblemDetailResponse = z.infer<typeof problemDetailResponse>;
