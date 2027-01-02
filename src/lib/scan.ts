import "server-only";

import { NotARecipe, pickTags, scanRecipe, type Scan } from "@/lib/ai";
import { peopleNames } from "@/lib/people";
import { MAX_PHOTOS } from "@/lib/photo-limits";
import { isOwnPhoto, photoUrls, readPhoto } from "@/lib/photos";

/** The route that calls this needs a `maxDuration` above it, so the person gets an answer and not a timeout. */
export const READ_FOR_MS = 90_000;

export type ScanAnswer =
  | (Scan & { photoUrls: string[]; reason?: undefined })
  | { reason: "no-photos" | "not-a-recipe" | "unreadable" };

/** Reads one recipe from photos kept by `keepPhoto`. If it fails, the photos are still there to try again or type from. */
export async function scanPhotos(paths: string[], memberId: string): Promise<ScanAnswer> {
  if (paths.length === 0 || paths.length > MAX_PHOTOS || !paths.every((p) => isOwnPhoto("scans", p, memberId))) return { reason: "no-photos" };
  try {
    const [photos, people, urls] = await Promise.all([Promise.all(paths.map(readPhoto)), peopleNames(), photoUrls(paths)]);
    const scan = await scanRecipe(photos, people, AbortSignal.timeout(READ_FOR_MS));
    return { ...scan, draft: { ...scan.draft, tags: await pickTags(scan.draft), originalImagePaths: paths }, photoUrls: urls };
  } catch (err) {
    if (err instanceof NotARecipe) return { reason: "not-a-recipe" };
    console.error("scan failed", err);
    return { reason: "unreadable" };
  }
}
