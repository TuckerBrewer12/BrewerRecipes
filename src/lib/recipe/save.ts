import "server-only";

import { ingredientLine, type RecipeDraft } from "@/lib/models";
import { parseQuantity } from "@/lib/recipe/quantity";
import { buildSearchText } from "@/lib/recipe/search";
import { db } from "@/lib/supabase";

/** The recipe being changed, and its `updatedAt` at the moment it was opened. */
export type Editing = { id: string; openedAt: string };

/**
 * `newer` means someone else saved first: who, and the time to send back to save over it on purpose.
 * `deleted` means the recipe was deleted while it was open.
 * `refused` means this member may not change it: only an admin or whoever added it can.
 */
export type Written =
  | { id: string; newer?: undefined; deleted?: undefined; refused?: undefined }
  | { id?: undefined; newer: { by: string; openedAt: string }; deleted?: undefined; refused?: undefined }
  | { id?: undefined; newer?: undefined; deleted: true; refused?: undefined }
  | { id?: undefined; newer?: undefined; deleted?: undefined; refused: true };

/** The only way to save a recipe. It fills in what `save_recipe` needs and the draft doesn't hold. Check who is signed in first. */
export async function writeRecipe(draft: RecipeDraft, memberId: string, opts: { editing?: Editing; basedOn?: string } = {}): Promise<Written> {
  const kept = {
    ...draft,
    ingredients: draft.ingredients
      .filter((i) => i.name.trim())
      .map((i) => ({ ...i, amount: parseQuantity(i.quantity), originalText: i.originalText?.trim() || ingredientLine(i) })),
    steps: draft.steps.filter((s) => s.text.trim()),
  };
  // Built from what is kept, so a recipe is never found by a row that was dropped.
  const clean = { ...kept, searchText: buildSearchText(kept) };
  const { editing } = opts;
  if (!editing) {
    const { data, error } = await db().rpc("save_recipe", { p_draft: clean, p_member: memberId, p_based_on: opts.basedOn ?? null });
    if (error) throw error;
    return { id: data as string };
  }
  const { data: id, error } = await db().rpc("save_recipe_if_unchanged", {
    p_draft: clean,
    p_member: memberId,
    p_id: editing.id,
    p_opened_at: editing.openedAt,
  });
  if (error?.message === "recipe not found") return { deleted: true };
  if (error?.message === "not allowed") return { refused: true };
  if (error) throw error;
  if (id) return { id: id as string };

  const now = await db().from("recipes").select("updated_at, editor:members!recipes_last_edited_by_fkey(name)").eq("id", editing.id).single();
  if (now.error) throw now.error;
  const editor = now.data.editor as unknown as { name: string } | null;
  return { newer: { by: editor?.name ?? "Someone", openedAt: now.data.updated_at } };
}
