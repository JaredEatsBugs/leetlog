import { updateMeRequest, type MeResponse } from "@/contracts/me";
import type { User } from "@/db/schema";
import { env } from "@/env";
import { getCurrentUser } from "@/server/current-user";
import { parseBody, unauthorized } from "@/server/http";
import { updateUserSettings } from "@/server/users";

function toMeResponse(user: User): MeResponse {
  return {
    id: user.id,
    name: user.name,
    image: user.image,
    timezone: user.timezone,
    dayStartHour: user.dayStartHour,
    dailyGoal: user.dailyGoal,
    authMode: env.AUTH_MODE,
  };
}

/** GET /api/me: the current user and their settings, or 401. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  return Response.json(toMeResponse(user));
}

/** PATCH /api/me: change time zone, day start hour or daily goal. Returns the updated user. */
export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const body = await parseBody(request, updateMeRequest);
  if (!body.ok) return body.response;

  const updated = await updateUserSettings(user.id, body.data);
  if (!updated) return unauthorized();
  return Response.json(toMeResponse(updated));
}
