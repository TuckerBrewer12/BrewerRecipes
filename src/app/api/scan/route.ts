import { NextResponse } from "next/server";
import { z } from "zod";

import { scanRecipe } from "@/lib/ai";
import { getCurrentMember } from "@/lib/auth";
import { hasKey } from "@/lib/keys";
import { listPeople } from "@/lib/queries";
import { signedUrls, uploadPhoto } from "@/lib/supabase";

export const maxDuration = 60;
// Stop reading before the host stops us, so the answer still says where the photos were kept.
const READ_FOR = 45_000;

const MAX_IMAGES = 6;
// What Claude can read. The browser turns photos into small JPEGs first, so these are rarely hit.
const READABLE = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 3.5 * 1024 * 1024;

export async function POST(request: Request) {
  const me = await getCurrentMember();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const form = await request.formData();
  const files = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return NextResponse.json({ error: "Add a photo of the recipe." }, { status: 400 });
  if (files.length > MAX_IMAGES) return NextResponse.json({ error: `Up to ${MAX_IMAGES} photos.` }, { status: 400 });
  if (files.some((f) => !READABLE.includes(f.type))) {
    return NextResponse.json(
      { error: "This browser can’t open that kind of photo. Add it from the phone that took it, or save it as a JPEG first." },
      { status: 415 },
    );
  }
  if (files.some((f) => f.size > MAX_BYTES)) return NextResponse.json({ error: "That photo is too big." }, { status: 413 });

  // Trying again sends the same id, so the photos replace the first copy instead of piling up.
  const asked = z.uuid().safeParse(form.get("scanId"));
  const folder = `scans/${me.id}/${asked.success ? asked.data : crypto.randomUUID()}`;
  const images = await Promise.all(
    files.map(async (f) => ({ data: new Uint8Array(await f.arrayBuffer()), mediaType: f.type })),
  );

  let paths: string[];
  try {
    paths = await Promise.all(files.map((f, i) => uploadPhoto(`${folder}/${i}.jpg`, f, { replace: true })));
  } catch (err) {
    console.error("scan upload failed", err);
    return NextResponse.json({ error: "Couldn’t save that photo. Try again." }, { status: 502 });
  }

  if (!(await hasKey("ANTHROPIC_API_KEY"))) {
    return NextResponse.json(
      { error: "Reading photos isn’t connected on this test copy yet. The photo was kept, so you can type the recipe in next to it.", originalImagePaths: paths },
      { status: 503 },
    );
  }

  try {
    const people = await listPeople();
    const [{ draft, warnings }, urls] = await Promise.all([
      scanRecipe(images, people.map((p) => p.name), AbortSignal.timeout(READ_FOR)),
      signedUrls(paths),
    ]);
    draft.originalImagePaths = paths;
    return NextResponse.json({ draft, warnings, photoUrls: paths.map((p) => urls[p]).filter(Boolean) });
  } catch (err) {
    console.error("scan parse failed", err);
    return NextResponse.json(
      { error: "Couldn’t read that one. Try again, or type it in and we’ll keep the photo with it.", originalImagePaths: paths },
      { status: 502 },
    );
  }
}
