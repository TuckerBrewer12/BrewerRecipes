import "server-only";

import { NotARecipe, scanRecipe, type Scan } from "@/lib/ai";
import { isOwnScan, photoUrls, readPhoto } from "@/lib/photos";
import { db } from "@/lib/supabase";

export const MAX_PHOTOS = 6;
/** The route that calls this needs a `maxDuration` above it, so the person gets an answer and not a timeout. */
export const READ_FOR_MS = 90_000;

export type ScanAnswer =
  | (Scan & { photoUrls: string[]; reason?: undefined })
  | { reason: "no-photos" | "not-a-recipe" | "unreadable" };

/** Reads one recipe from photos kept by `keepScanPhoto`. If it fails, the photos are still there to try again or type from. */
export async function scanPhotos(paths: string[], memberId: string): Promise<ScanAnswer> {
  if (paths.length === 0 || paths.length > MAX_PHOTOS || !paths.every((p) => isOwnScan(p, memberId))) return { reason: "no-photos" };
  try {
    const [photos, people, urls] = await Promise.all([Promise.all(paths.map(readPhoto)), peopleNames(), photoUrls(paths)]);
    const scan = await scanRecipe(photos, people, AbortSignal.timeout(READ_FOR_MS));
    return { ...scan, draft: { ...scan.draft, originalImagePaths: paths }, photoUrls: urls };
  } catch (err) {
    if (err instanceof NotARecipe) return { reason: "not-a-recipe" };
    console.error("scan failed", err);
    return { reason: "unreadable" };
  }
}

async function peopleNames(): Promise<string[]> {
  const { data, error } = await db().from("people").select("name").order("name");
  if (error) throw error;
  return data.map((p) => p.name as string);
}
