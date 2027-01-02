import "server-only";

import { pickTags } from "@/lib/ai";
import { recipeDraftSchema } from "@/lib/models";
import { isOwnPhoto } from "@/lib/photos";
import { writeRecipe, type Editing, type Written } from "@/lib/recipe/save";

export type Submitted = Written | { error: string; id?: undefined; newer?: undefined; deleted?: undefined; refused?: undefined };

/** Checks a draft sent from the browser and saves it. `addTags` is for one nobody has tagged. Check who is signed in first. */
export async function submitRecipe(input: unknown, memberId: string, { addTags, ...opts }: { editing?: Editing; basedOn?: string; addTags?: boolean } = {}): Promise<Submitted> {
  const parsed = recipeDraftSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Something in the form isn’t right." };
  if (!parsed.data.originalImagePaths.every((p) => isOwnPhoto("scans", p, memberId))) return { error: "Those photos can’t be used. Add them again." };
  try {
    const draft = addTags ? { ...parsed.data, tags: await pickTags(parsed.data) } : parsed.data;
    return await writeRecipe(draft, memberId, opts);
  } catch (err) {
    console.error("save failed", err);
    return { error: "Couldn’t save. Try again." };
  }
}
