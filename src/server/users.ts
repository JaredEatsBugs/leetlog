import { eq } from "drizzle-orm";
import type { z } from "zod";
import type { updateMeRequest } from "@/contracts/me";
import { db } from "@/db";
import { users, type User } from "@/db/schema";

export async function updateUserSettings(
  id: string,
  patch: z.output<typeof updateMeRequest>,
): Promise<User | null> {
  const [user] = await db.update(users).set(patch).where(eq(users.id, id)).returning();
  return user ?? null;
}
