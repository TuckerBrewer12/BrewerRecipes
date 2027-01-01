import { z } from "zod";

import { scanPhotos } from "@/lib/scan";
import { getCurrentMember } from "@/lib/sign-in/current-member";

export const maxDuration = 120;

const bodySchema = z.object({ paths: z.array(z.string()) });

export async function POST(request: Request) {
  const me = await getCurrentMember();
  if (!me) return Response.json({ error: "Sign in to scan a recipe." }, { status: 401 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  return Response.json(await scanPhotos(body.success ? body.data.paths : [], me.id));
}
