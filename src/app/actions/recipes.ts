"use server";

import { revalidatePath } from "next/cache";

import type { RecipeDraft } from "@/lib/models";
import { removeRecipe } from "@/lib/recipe/remove";
import type { Editing } from "@/lib/recipe/save";
import { submitRecipe, type Submitted } from "@/lib/recipe/submit";
import { requireMember } from "@/lib/sign-in/current-member";

/** `copyOf` is the recipe this one was copied from. Anyone in the family may copy any recipe. `addTags` is for one nobody has tagged. */
export async function saveNewRecipe(draft: RecipeDraft, { copyOf, addTags }: { copyOf?: string; addTags?: boolean } = {}): Promise<Submitted> {
  const me = await requireMember();
  const result = await submitRecipe(draft, me.id, { basedOn: copyOf && String(copyOf), addTags: addTags === true });
  if (result.id) revalidatePath("/recipes");
  return result;
}

/** Saves over a recipe. The database refuses anyone but an admin or whoever added it. */
export async function saveRecipeChanges(draft: RecipeDraft, editing: Editing): Promise<Submitted> {
  const me = await requireMember();
  const result = await submitRecipe(draft, me.id, { editing: { id: String(editing.id), openedAt: String(editing.openedAt) } });
  if (result.id) revalidatePath("/", "layout");
  return result;
}

export async function deleteRecipe(recipeId: string): Promise<{ done: boolean }> {
  const me = await requireMember();
  const done = await removeRecipe(recipeId, me);
  if (done) revalidatePath("/", "layout");
  return { done };
}
