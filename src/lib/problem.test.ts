import { describe, expect, it } from "vitest";
import { summarizeProblem, type ProblemAttempt } from "./problem";

const settings = { timezone: "Asia/Shanghai", dayStartHour: 4 };
const today = "2026-11-24";

/** An attempt at 20:00 Shanghai time on `day`. */
function at(
  day: string,
  result: ProblemAttempt["result"],
  durationMinutes: number | null = null,
): ProblemAttempt {
  return { problemId: 1, attemptedAt: new Date(`${day}T12:00:00Z`), result, durationMinutes };
}

describe("summarizeProblem", () => {
  it("handles a problem the user never attempted", () => {
    expect(summarizeProblem([], today, settings)).toEqual({
      attempts: 0,
      soloAttempts: 0,
      firstDay: null,
      lastDay: null,
      bestSoloMinutes: null,
      review: null,
    });
  });

  it("counts attempts and finds the first and last day in any order", () => {
    const s = summarizeProblem(
      [at("2026-11-20", "solo"), at("2026-11-10", "hint"), at("2026-11-15", "solo")],
      today,
      settings,
    );
    expect(s).toMatchObject({
      attempts: 3,
      soloAttempts: 2,
      firstDay: "2026-11-10",
      lastDay: "2026-11-20",
      review: null,
    });
  });

  it("takes the fastest independent solve, ignoring assisted ones and missing times", () => {
    const s = summarizeProblem(
      [at("2026-11-01", "solution", 5), at("2026-11-02", "solo", 30), at("2026-11-03", "solo", 18)],
      today,
      settings,
    );
    expect(s.bestSoloMinutes).toBe(18);
    expect(
      summarizeProblem([at("2026-11-02", "solo")], today, settings).bestSoloMinutes,
    ).toBeNull();
  });

  it("reports a review scheduled for later with negative overdueDays", () => {
    expect(summarizeProblem([at("2026-11-23", "hint")], today, settings).review).toEqual({
      dueDay: "2026-11-26",
      overdueDays: -2,
      reviewNumber: 1,
      lastResult: "hint",
      lastAttemptDay: "2026-11-23",
    });
  });

  it("reports an overdue review", () => {
    const s = summarizeProblem(
      [at("2026-11-10", "solution"), at("2026-11-20", "solution")],
      today,
      settings,
    );
    expect(s.review).toMatchObject({ dueDay: "2026-11-21", overdueDays: 3, reviewNumber: 2 });
  });
});
