import "server-only";

import type { Member, RecipeRef } from "@/lib/models";
import { db } from "@/lib/supabase";

export type DeletedRecipe = RecipeRef & { deletedAt: string; deletedBy: string | null };

/** Everyone who can sign in, by name. */
export async function listMembers(): Promise<Member[]> {
  const { data, error } = await db()
    .from("members")
    .select("id, name, phone, is_admin, large_text")
    .is("removed_at", null)
    .order("name")
    .order("id");
  if (error) throw error;
  return data.map((m) => ({ id: m.id, name: m.name, phone: m.phone, isAdmin: m.is_admin, largeText: m.large_text }));
}

/** Newest first. */
export async function listDeletedRecipes(): Promise<DeletedRecipe[]> {
  const { data, error } = await db()
    .from("recipes")
    .select("id, title, deleted_at, by:members!recipes_deleted_by_fkey(name)")
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
  if (error) throw error;
  return data.map((r) => ({
    id: r.id,
    title: r.title,
    deletedAt: r.deleted_at,
    deletedBy: (r.by as unknown as { name: string } | null)?.name ?? null,
  }));
}
