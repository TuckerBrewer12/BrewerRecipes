import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { Truth } from "./score";

export type Card = { name: string; photos: string[]; truth: Truth };

/**
 * "pie.1.jpg" and "pie.2.jpg" are two photos of one recipe, sent together. "pie.glare.1.jpg" is
 * a second set of photos of it, tested on its own against the same answer.
 */
export function groupPhotos(files: string[], truths: Truth[]): Card[] {
  const sets = new Map<string, string[]>();
  for (const file of files.filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()) {
    const name = file.replace(/(\.\d+)?\.[^.]+$/, "");
    sets.set(name, [...(sets.get(name) ?? []), file]);
  }
  const cards = [...sets].map(([name, photos]) => {
    const truth = truths.find((t) => name === t.id || name.startsWith(t.id + "."));
    if (!truth) throw new Error(`No answer in truth.json for ${photos[0]}`);
    return { name, photos, truth };
  });
  const unread = truths.filter((t) => !cards.some((c) => c.truth === t));
  if (unread.length) throw new Error(`No photo for: ${unread.map((t) => t.id).join(", ")}`);
  return cards;
}

export function loadCards(folder: string): Card[] {
  const truths: Truth[] = JSON.parse(readFileSync(join(folder, "truth.json"), "utf8"));
  return groupPhotos(readdirSync(folder), truths).map((c) => ({ ...c, photos: c.photos.map((p) => join(folder, p)) }));
}
