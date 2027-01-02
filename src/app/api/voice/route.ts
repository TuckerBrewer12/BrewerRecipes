import { z } from "zod";

import { getCurrentMember } from "@/lib/sign-in/current-member";
import { recipeFromWords } from "@/lib/voice";
import { MAX_SAID } from "@/lib/voice-answer";

export const maxDuration = 120;

const bodySchema = z.object({ said: z.string().trim().min(1).max(MAX_SAID) });

export async function POST(request: Request) {
  const me = await getCurrentMember();
  if (!me) return Response.json({ error: "Sign in to add a recipe." }, { status: 401 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Nothing was said, or too much." }, { status: 400 });
  return Response.json(await recipeFromWords(body.data.said));
}
