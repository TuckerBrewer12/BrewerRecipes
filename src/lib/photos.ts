import "server-only";
import sharp from "sharp";

import { db, PHOTO_BUCKET } from "@/lib/supabase";

/** The list-sized copy of a photo. Made the first time anyone needs it, then kept next to the photos and reused. */
export async function smallPhoto(path: string): Promise<Blob | null> {
  const photos = db().storage.from(PHOTO_BUCKET);
  const copy = `small/${path}.webp`;
  const kept = await photos.download(copy);
  if (kept.data) return kept.data;

  const original = await photos.download(path);
  if (!original.data) return null;
  try {
    const small = await sharp(await original.data.arrayBuffer()).rotate().resize(560, 420, { fit: "cover" }).webp({ quality: 72 }).toBuffer();
    const file = new Blob([new Uint8Array(small)], { type: "image/webp" });
    // If keeping it fails, the photo still shows and the next visit tries again.
    const { error } = await photos.upload(copy, file, { contentType: "image/webp", upsert: true });
    if (error) console.error("small photo not kept", path, error);
    return file;
  } catch (err) {
    console.error("small photo failed", path, err);
    return null;
  }
}
