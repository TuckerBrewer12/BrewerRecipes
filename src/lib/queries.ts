import "server-only";

import { db } from "@/lib/supabase";
import type { Member, PersonRef } from "@/lib/models";

type Row = Record<string, unknown>;
const one = <T = Row,>(v: unknown): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null)) as T | null;

export async function listPeople(): Promise<PersonRef[]> {
  const { data } = await db().from("people").select("id, name").order("name");
  return (data ?? []) as PersonRef[];
}

export async function listMembers(): Promise<Member[]> {
  const { data } = await db()
    .from("members")
    .select("id, name, phone, is_admin, large_text, created_at")
    .is("removed_at", null)
    .order("created_at");
  return (data ?? []).map((m) => ({ id: m.id, name: m.name, phone: m.phone, isAdmin: m.is_admin, largeText: m.large_text }));
}

export async function deletedRecipes() {
  const { data } = await db()
    .from("recipes")
    .select("id, title, deleted_at, uploader:members!recipes_uploader_id_fkey(name)")
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
  return ((data ?? []) as Row[]).map((r) => ({
    id: String(r.id),
    title: String(r.title),
    deletedAt: String(r.deleted_at),
    by: String(one<Row>(r.uploader)?.name ?? ""),
  }));
}
