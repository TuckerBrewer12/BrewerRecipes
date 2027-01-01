import { NextResponse } from "next/server";

import { getCurrentMember } from "@/lib/auth";
import { smallPhoto } from "@/lib/photos";

/** A photo cut down for the recipe list: about 30 KB instead of a few hundred. */
export async function GET(request: Request) {
  if (!(await getCurrentMember())) return new NextResponse(null, { status: 401 });
  const path = new URL(request.url).searchParams.get("path");
  if (!path) return new NextResponse(null, { status: 400 });
  const small = await smallPhoto(path);
  if (!small) return new NextResponse(null, { status: 404 });
  return new NextResponse(small, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
