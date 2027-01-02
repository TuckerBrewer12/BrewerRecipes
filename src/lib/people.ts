import "server-only";

import type { Member } from "@/lib/models";
import { db } from "@/lib/supabase";

export async function peopleNames(): Promise<string[]> {
  const { data, error } = await db().from("people").select("name").order("name");
  if (error) throw error;
  return data.map((p) => p.name as string);
}

/** The name on a member's own recipes. It can differ from the name they are signed in with. */
export async function personName(member: Member): Promise<string> {
  const { data, error } = await db().from("people").select("name").eq("member_id", member.id).maybeSingle();
  if (error) throw error;
  return data?.name ?? member.name;
}
