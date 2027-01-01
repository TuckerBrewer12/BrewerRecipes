import "server-only";

import { db } from "@/lib/supabase";

export async function peopleNames(): Promise<string[]> {
  const { data, error } = await db().from("people").select("name").order("name");
  if (error) throw error;
  return data.map((p) => p.name as string);
}
