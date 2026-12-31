import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { Member } from "@/lib/models";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { db } from "@/lib/supabase";

export const getCurrentMember = cache(async (): Promise<Member | null> => {
  const jar = await cookies();
  const memberId = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!memberId) return null;
  const { data, error } = await db()
    .from("members")
    .select("id, name, phone, is_admin, large_text")
    .eq("id", memberId)
    .is("removed_at", null)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, name: data.name, phone: data.phone, isAdmin: data.is_admin, largeText: data.large_text };
});

export async function requireMember(): Promise<Member> {
  const member = await getCurrentMember();
  if (!member) redirect("/login");
  return member;
}

export async function requireAdmin(): Promise<Member> {
  const member = await requireMember();
  if (!member.isAdmin) redirect("/");
  return member;
}
