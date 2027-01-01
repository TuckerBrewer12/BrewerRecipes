"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireMember } from "@/lib/auth";
import { getRecipe } from "@/lib/recipe/get";
import { recipeDraftSchema, recipeToDraft, type RecipeDraft } from "@/lib/models";
import { writeRecipe, type Editing, type Written } from "@/lib/recipe/save";
import { db } from "@/lib/supabase";

export type SaveResult = { id?: string; error?: string; newer?: Written["newer"] };

export async function saveRecipe(input: RecipeDraft, editing?: Editing): Promise<SaveResult> {
  const me = await requireMember();
  const parsed = recipeDraftSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Something in the form isn’t right." };
  try {
    const { id, newer, deleted } = await writeRecipe(parsed.data, me.id, { editing });
    if (newer) return { newer };
    if (deleted) return { error: "Someone deleted this recipe while you were editing it, so it can’t be saved." };
    revalidatePath("/recipes");
    revalidatePath(`/recipes/${id}`);
    return { id };
  } catch (err) {
    console.error("save failed", err);
    return { error: "Couldn’t save. Try again." };
  }
}

export async function deleteRecipe(recipeId: string): Promise<{ error?: string }> {
  const me = await requireMember();
  const { data, error: readError } = await db().from("recipes").select("uploader_id").eq("id", recipeId).maybeSingle();
  if (!readError && data?.uploader_id !== me.id) return { error: "Only the person who added a recipe can delete it." };
  const { error } = readError ? { error: readError } : await db().from("recipes").update({ deleted_at: new Date().toISOString() }).eq("id", recipeId);
  if (error) {
    console.error("delete failed", error);
    return { error: "Couldn’t delete that. Try again." };
  }
  revalidatePath("/recipes");
  redirect("/recipes");
}

export async function copyRecipe(recipeId: string) {
  const me = await requireMember();
  const [src, { data: mine }] = await Promise.all([
    getRecipe(recipeId),
    db().from("people").select("name").eq("member_id", me.id).maybeSingle(),
  ]);
  if (!src) throw new Error("Recipe not found.");
  const { id } = await writeRecipe({ ...recipeToDraft(src), ownerName: mine?.name ?? me.name }, me.id, { basedOn: src.id });
  revalidatePath("/recipes");
  redirect(`/recipes/${id}/edit`);
}

const cookSchema = z.object({
  recipeId: z.string().uuid(),
  note: z.string().max(1000).optional(),
  cookedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function logCook(input: z.infer<typeof cookSchema>): Promise<{ error?: string }> {
  const me = await requireMember();
  const { recipeId, note, cookedOn } = cookSchema.parse(input);
  const { error } = await db()
    .from("cook_logs")
    .insert({ recipe_id: recipeId, member_id: me.id, note: note?.trim() || null, ...(cookedOn ? { cooked_on: cookedOn } : {}) });
  if (error) {
    console.error("cook log failed", error);
    return { error: "Couldn’t save. Try again." };
  }
  revalidatePath(`/recipes/${recipeId}`);
  return {};
}

export async function addRecipeComment(recipeId: string, body: string): Promise<{ error?: string }> {
  const me = await requireMember();
  const text = body.trim();
  if (!text) return {};
  const { error } = await db().from("comments").insert({ recipe_id: recipeId, author_id: me.id, body: text.slice(0, 2000) });
  if (error) {
    console.error("comment failed", error);
    return { error: "Couldn’t post that. Try again." };
  }
  revalidatePath(`/recipes/${recipeId}`, "layout");
  return {};
}

export async function deleteComment(recipeId: string, commentId: string): Promise<{ error?: string }> {
  const me = await requireMember();
  const { error } = await db().from("comments").update({ deleted_at: new Date().toISOString() }).eq("id", commentId).eq("author_id", me.id);
  if (error) {
    console.error("comment delete failed", error);
    return { error: "Couldn’t delete that. Try again." };
  }
  revalidatePath(`/recipes/${recipeId}`, "layout");
  return {};
}
