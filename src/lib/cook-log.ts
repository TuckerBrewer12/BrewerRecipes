import "server-only";

import type { CookLog, MemberRef } from "@/lib/models";
import { db } from "@/lib/supabase";

// Cooks of a deleted recipe are left out, because there is no page to open. They come back if the recipe does.
const COOK = "id, cookedOn:cooked_on, note, member:members!inner(id, name), recipe:recipes!inner(id, title)";

/** The newest cooks, of everyone or of one member, and whether there are older ones. */
export async function getCookLog(count: number, memberId?: string): Promise<{ cooks: CookLog[]; more: boolean }> {
  let query = db().from("cook_logs").select(COOK).is("recipe.deleted_at", null);
  if (memberId) query = query.eq("member_id", memberId);
  const { data, error } = await query
    .order("cooked_on", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id")
    .limit(count + 1);
  if (error) throw new Error(`Couldn't read the cook log: ${error.message}`);
  const cooks = data as unknown as CookLog[];
  return { cooks: cooks.slice(0, count), more: cooks.length > count };
}

/** Whether this is a cook of this recipe that this member logged. */
export async function isMyCook(cookId: string, recipeId: string, memberId: string): Promise<boolean> {
  const { data, error } = await db().from("cook_logs").select("id").match({ id: cookId, recipe_id: recipeId, member_id: memberId }).maybeSingle();
  if (error && error.code !== "22P02") throw new Error(`Couldn't read the cook log: ${error.message}`);
  return Boolean(data);
}

export type Profile = MemberRef & { recipes: number; cooks: number; posts: number };

/** Works for removed members too, because what they cooked and posted stays. Null if there is no such member. */
export async function getProfile(memberId: string): Promise<Profile | null> {
  const count = { count: "exact", head: true } as const;
  const [member, recipes, cooks, posts] = await Promise.all([
    db().from("members").select("id, name").eq("id", memberId).maybeSingle(),
    db().from("recipes").select("id", count).eq("uploader_id", memberId).is("deleted_at", null),
    db().from("cook_logs").select("id, recipe:recipes!inner(id)", count).eq("member_id", memberId).is("recipe.deleted_at", null),
    db().from("posts").select("id", count).eq("author_id", memberId).is("deleted_at", null),
  ]);
  if (member.error?.code === "22P02") return null; // not an id at all
  const error = member.error ?? recipes.error ?? cooks.error ?? posts.error;
  if (error) throw new Error(`Couldn't read the profile: ${error.message}`);
  return member.data && { ...member.data, recipes: recipes.count ?? 0, cooks: cooks.count ?? 0, posts: posts.count ?? 0 };
}
