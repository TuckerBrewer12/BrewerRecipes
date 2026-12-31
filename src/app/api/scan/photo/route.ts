import { NextResponse } from "next/server";

import { getCurrentMember } from "@/lib/auth";
import { MAX_PHOTO_BYTES, PHOTO_TYPES } from "@/lib/scan";
import { uploadPhoto } from "@/lib/supabase";

export async function POST(request: Request) {
  const me = await getCurrentMember();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const photo = (await request.formData()).get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return NextResponse.json({ error: "Add a photo of the recipe." }, { status: 400 });
  }
  const ext = PHOTO_TYPES[photo.type];
  if (!ext) return NextResponse.json({ error: "That file isn’t a photo we can read. Try a JPEG or PNG." }, { status: 400 });
  if (photo.size > MAX_PHOTO_BYTES) return NextResponse.json({ error: "That photo is too big." }, { status: 413 });

  try {
    const path = await uploadPhoto(`scans/${crypto.randomUUID()}.${ext}`, photo);
    return NextResponse.json({ path });
  } catch (err) {
    console.error("scan upload failed", err);
    return NextResponse.json({ error: "Couldn’t upload the photo. Try again." }, { status: 502 });
  }
}
