"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireMember } from "@/lib/auth";
import { ingredientLine, recipeDraftSchema, type RecipeDraft } from "@/lib/recipe/draft";
import { parseQuantity } from "@/lib/recipe/quantity";
import { buildSearchText } from "@/lib/recipe/search";
import { db } from "@/lib/supabase";

async function writeRecipe(draft: RecipeDraft, memberId: string, opts: { id?: string; basedOn?: string } = {}): Promise<string> {
  const clean = {
    ...draft,
    ingredients: draft.ingredients
      .filter((i) => i.name.trim())
      .map((i) => ({ ...i, amount: parseQuantity(i.quantity), originalText: i.originalText?.trim() || ingredientLine(i) })),
    steps: draft.steps.filter((s) => s.text.trim()),
    searchText: buildSearchText(draft),
  };
  const { data, error } = await db().rpc("save_recipe", {
    p_draft: clean,
    p_member: memberId,
    p_id: opts.id ?? null,
    p_based_on: opts.basedOn ?? null,
  });
  if (error) throw error;
  return data as string;
}

export type SaveResult = { id?: string; error?: string };

/** Saves without leaving the page. Bulk scanning uses this. */
export async function saveRecipeInPlace(input: RecipeDraft, recipeId?: string): Promise<SaveResult> {
  const me = await requireMember();
  const parsed = recipeDraftSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Something in the form isn’t right." };
  try {
    const id = await writeRecipe(parsed.data, me.id, { id: recipeId });
    revalidatePath("/recipes");
    revalidatePath(`/recipes/${id}`);
    return { id };
  } catch (err) {
    console.error("save failed", err);
    return { error: "Couldn’t save. Try again." };
  }
}

export async function saveRecipe(input: RecipeDraft, recipeId?: string): Promise<SaveResult> {
  const result = await saveRecipeInPlace(input, recipeId);
  if (!result.id) return result;
  redirect(`/recipes/${result.id}`);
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
  const { data: src } = await db().from("recipes").select("*").eq("id", recipeId).is("deleted_at", null).maybeSingle();
  if (!src) throw new Error("Recipe not found.");
  const { data: mine } = await db().from("people").select("name").eq("member_id", me.id).maybeSingle();

  const [{ data: ings }, { data: steps }] = await Promise.all([
    db().from("ingredients").select("*").eq("recipe_id", recipeId).order("position"),
    db().from("steps").select("*, step_inputs!step_inputs_step_id_fkey(ingredient_id, input_step_id)").eq("recipe_id", recipeId).order("position"),
  ]);
  const draft: RecipeDraft = {
    title: src.title,
    ownerName: mine?.name ?? me.name,
    category: src.category,
    tags: src.tags ?? [],
    makes: src.makes ?? "",
    prepTime: src.prep_time ?? "",
    cookTime: src.cook_time ?? "",
    source: src.source ?? "",
    notes: src.notes ?? "",
    ingredients: (ings ?? []).map((i) => ({
      key: i.id,
      section: i.section,
      quantity: i.quantity_text ?? "",
      unit: i.unit ?? "",
      name: i.name,
      brand: i.brand ?? "",
      note: i.note ?? "",
      originalText: i.original_text,
      linkedRecipeId: i.linked_recipe_id,
    })),
    steps: (steps ?? []).map((s) => ({
      key: s.id,
      section: s.section,
      text: s.text,
      uses: (s.step_inputs ?? []).map((x: { ingredient_id: string | null; input_step_id: string | null }) => (x.ingredient_id ?? x.input_step_id)!),
    })),
    originalImagePaths: [],
  };
  const id = await writeRecipe(draft, me.id, { basedOn: src.id });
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
  revalidatePath(`/recipes/${recipeId}`);
  return {};
}
