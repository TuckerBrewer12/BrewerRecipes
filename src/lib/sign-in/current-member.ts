import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { Member } from "@/lib/models";
import { readSession, SESSION_COOKIE } from "@/lib/sign-in/session";
import { db } from "@/lib/supabase";

// Reads the member from the database on every request, so removing someone signs them out.
export const getCurrentMember = cache(async (): Promise<Member | null> => {
  const id = await readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!id) return null;
  const { data, error } = await db()
    .from("members")
    .select("id, name, phone, is_admin, large_text")
    .eq("id", id)
    .is("removed_at", null)
    .maybeSingle();
  if (error) throw new Error(`Couldn't read the signed-in member: ${error.message}`);
  return data && { id: data.id, name: data.name, phone: data.phone, isAdmin: data.is_admin, largeText: data.large_text };
});

export async function requireMember(): Promise<Member> {
  return (await getCurrentMember()) ?? redirect("/login");
}

export async function requireAdmin(): Promise<Member> {
  const member = await requireMember();
  return member.isAdmin ? member : redirect("/");
}
