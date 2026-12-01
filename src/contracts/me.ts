import { z } from "zod";
import { isValidTimeZone } from "@/lib/timezone";

// Request/response shapes shared by the API, the web UI and (later) the Chrome extension.

export const meResponse = z.object({
  id: z.string(),
  name: z.string().nullable(),
  image: z.string().nullable(),
  /** IANA time zone; "which day is it" is computed in it. */
  timezone: z.string(),
  /** Hour (0–23) at which the user's day starts. */
  dayStartHour: z.number().int(),
  dailyGoal: z.number().int(),
  authMode: z.enum(["local", "github"]),
});

export type MeResponse = z.infer<typeof meResponse>;

/** PATCH /api/me — change any of the user's settings. Responds with the updated MeResponse. */
export const updateMeRequest = z
  .object({
    timezone: z.string().trim().refine(isValidTimeZone, "unknown time zone"),
    dayStartHour: z.number().int().min(0).max(23),
    dailyGoal: z.number().int().min(1).max(50),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, "nothing to update");

export type UpdateMeRequest = z.input<typeof updateMeRequest>;
