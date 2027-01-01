import { NextResponse } from "next/server";
import sharp from "sharp";

import { getCurrentMember } from "@/lib/sign-in/current-member";
import { db, PHOTO_BUCKET } from "@/lib/supabase";

/** A photo cut down for the recipe list: about 30 KB instead of 700. */
export async function GET(request: Request) {
  if (!(await getCurrentMember())) return new NextResponse(null, { status: 401 });
  const path = new URL(request.url).searchParams.get("path");
  if (!path) return new NextResponse(null, { status: 400 });

  const { data } = await db().storage.from(PHOTO_BUCKET).download(path);
  if (!data) return new NextResponse(null, { status: 404 });
  try {
    const small = await sharp(await data.arrayBuffer()).rotate().resize(720, 540, { fit: "cover" }).webp({ quality: 72 }).toBuffer();
    return new NextResponse(new Uint8Array(small), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" },
    });
  } catch (err) {
    console.error("small photo failed", path, err);
    return new NextResponse(null, { status: 415 });
  }
}
