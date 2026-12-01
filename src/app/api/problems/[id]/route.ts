import { problemIdParam, type ProblemDetailResponse } from "@/contracts/problem-detail";
import { toDayKey } from "@/lib/day";
import { summarizeProblem } from "@/lib/problem";
import { problemAttempts } from "@/server/attempts";
import { getCurrentUser } from "@/server/current-user";
import { toAttemptDto, toProblemDto } from "@/server/dto";
import { notFound, unauthorized } from "@/server/http";
import { getProblem } from "@/server/problems";

/** GET /api/problems/:id: a catalog problem plus the user's attempts, stats and review status. */
export async function GET(_request: Request, ctx: RouteContext<"/api/problems/[id]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const id = problemIdParam.safeParse((await ctx.params).id);
  if (!id.success) return notFound("problem_not_found");

  const problem = await getProblem(id.data);
  if (!problem) return notFound("problem_not_found");

  const attempts = await problemAttempts(user.id, problem.id);
  const today = toDayKey(new Date(), user);
  const { review, ...stats } = summarizeProblem(attempts, today, user);

  return Response.json({
    problem: toProblemDto(problem),
    today,
    attempts: attempts.map((a) => toAttemptDto(a, problem, user)),
    stats,
    review,
  } satisfies ProblemDetailResponse);
}
