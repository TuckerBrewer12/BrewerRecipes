import "server-only";

import type { Member, Recipe } from "@/lib/models";
import { db } from "@/lib/supabase";

/** For deciding what to show. The database checks again when a recipe is saved or deleted. */
export function mayChange(recipe: Pick<Recipe, "uploader">, member: Member) {
  return member.isAdmin || recipe.uploader.id === member.id;
}

/** Takes a recipe out of the library. An admin can bring it back. False if this member may not, or it is already gone. */
export async function removeRecipe(recipeId: string, member: Member): Promise<boolean> {
  let change = db()
    .from("recipes")
    .update({ deleted_at: new Date().toISOString(), deleted_by: member.id })
    .eq("id", recipeId)
    .is("deleted_at", null);
  if (!member.isAdmin) change = change.eq("uploader_id", member.id);
  const { data, error } = await change.select("id");
  if (error) console.error("Couldn't delete a recipe:", error.message);
  return !error && data.length === 1;
}
