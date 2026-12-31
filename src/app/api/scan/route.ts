import { NextResponse } from "next/server";
import { z } from "zod";

import { parseRecipe } from "@/lib/ai";
import { getCurrentMember } from "@/lib/auth";
import { listPeople } from "@/lib/queries";
import { MAX_PHOTOS, SCAN_PATH } from "@/lib/scan";
import { downloadPhoto } from "@/lib/supabase";

export const maxDuration = 120;

const bodySchema = z.object({ paths: z.array(z.string().regex(SCAN_PATH)).min(1).max(MAX_PHOTOS) });

export async function POST(request: Request) {
  const me = await getCurrentMember();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Add a photo of the recipe." }, { status: 400 });
  const { paths } = body.data;

  try {
    const [images, people] = await Promise.all([Promise.all(paths.map(downloadPhoto)), listPeople()]);
    const parsed = await parseRecipe({ images, knownPeople: people.map((p) => p.name) });
    if (!parsed) return NextResponse.json({ reason: "not-a-recipe" }, { status: 422 });
    return NextResponse.json({ ...parsed, draft: { ...parsed.draft, originalImagePaths: paths } });
  } catch (err) {
    console.error("scan parse failed", err);
    return NextResponse.json({ reason: "unreadable" }, { status: 502 });
  }
}
