"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { requireMember } from "@/lib/sign-in/current-member";
import { SESSION_COOKIE } from "@/lib/sign-in/session";
import { db } from "@/lib/supabase";

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

export async function saveLargeText(on: boolean): Promise<{ saved: boolean }> {
  const me = await requireMember();
  const { error } = await db().from("members").update({ large_text: on === true }).eq("id", me.id);
  return { saved: !error };
}
