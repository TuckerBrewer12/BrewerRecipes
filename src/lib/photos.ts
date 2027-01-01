import "server-only";

import { db } from "@/lib/supabase";

const BUCKET = "photos";
const LINK_LASTS = 60 * 60;

/** Vercel refuses requests over 4.5 MB, so photos arrive one per request and stay under this. */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type KeptPhoto = { path: string; error?: undefined } | { path?: undefined; error: string };

/** Keeps one photo of a recipe. The path goes to `scanPhotos`, and then into the draft. */
export async function keepScanPhoto(photo: Blob, memberId: string): Promise<KeptPhoto> {
  const ext = EXTENSIONS[photo.type];
  if (!ext || photo.size === 0) return { error: "That file isn’t a photo we can read. Try a JPEG or PNG." };
  if (photo.size > MAX_PHOTO_BYTES) return { error: "That photo is too big." };
  const path = `scans/${memberId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db().storage.from(BUCKET).upload(path, photo, { contentType: photo.type });
  if (error) {
    console.error("photo upload failed", error);
    return { error: "Couldn’t save that photo. Try again." };
  }
  return { path };
}

/** Paths come back from the browser, so check them before reading or saving one. */
export function isOwnScan(path: string, memberId: string) {
  const [folder, owner, file, ...rest] = path.split("/");
  return folder === "scans" && owner === memberId && /^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(file ?? "") && rest.length === 0;
}

export async function readPhoto(path: string) {
  const { data, error } = await db().storage.from(BUCKET).download(path);
  if (error) throw error;
  return { data: new Uint8Array(await data.arrayBuffer()), mediaType: data.type };
}

/** Links that work for an hour, in the same order as the paths. */
export async function photoUrls(paths: string[]): Promise<string[]> {
  if (paths.length === 0) return [];
  const { data, error } = await db().storage.from(BUCKET).createSignedUrls(paths, LINK_LASTS);
  if (error) throw error;
  return data.map((d) => {
    if (!d.signedUrl) throw new Error(`no link for ${d.path}: ${d.error}`);
    return d.signedUrl;
  });
}
