"use server";

import { revalidatePath } from "next/cache";

import { canHaveCookedOn } from "@/lib/cooked-on";
import { requireMember } from "@/lib/sign-in/current-member";
import { db } from "@/lib/supabase";

const MAX_NOTE = 2000;

/** `id` is the new entry, or null if it wasn't added. `cookedOn` is the day on the cook's own calendar. */
export async function logCook(recipeId: string, cookedOn: string, note: string): Promise<{ id: string | null }> {
  const me = await requireMember();
  if (!canHaveCookedOn(cookedOn, new Date())) return { id: null };
  const { data: recipe, error: unread } = await db().from("recipes").select("id").eq("id", recipeId).is("deleted_at", null).maybeSingle();
  if (unread || !recipe) return { id: null };
  const { data, error } = await db()
    .from("cook_logs")
    .insert({ recipe_id: recipe.id, member_id: me.id, cooked_on: cookedOn, note: String(note).trim().slice(0, MAX_NOTE) || null })
    .select("id")
    .single();
  if (error) {
    console.error("logging a cook failed", error);
    return { id: null };
  }
  revalidatePath("/", "layout"); // the counts and lists that show it are on many pages
  return { id: data.id };
}

/** Only for the member who logged it. Undoing something already gone counts as done. */
export async function undoCook(cookId: string): Promise<{ ok: boolean }> {
  const me = await requireMember();
  const { error } = await db().from("cook_logs").delete().match({ id: cookId, member_id: me.id });
  if (error) console.error("undoing a cook failed", error);
  else revalidatePath("/", "layout");
  return { ok: !error };
}
