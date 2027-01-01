"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireMember } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/session";
import { db } from "@/lib/supabase";

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function setLargeText(on: boolean) {
  const me = await requireMember();
  await db().from("members").update({ large_text: on }).eq("id", me.id);
  revalidatePath("/", "layout");
}

export async function setMyName(name: string): Promise<{ error?: string }> {
  const me = await requireMember();
  const clean = name.trim().slice(0, 80);
  if (!clean) return { error: "Type a name first." };
  const { error } = await db().from("members").update({ name: clean }).eq("id", me.id);
  if (error) return { error: "Couldn’t save. Try again." };
  revalidatePath("/", "layout");
  return {};
}

export async function setUnits(units: "us" | "metric") {
  await requireMember();
  (await cookies()).set("units", units === "metric" ? "metric" : "us", { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax" });
  revalidatePath("/", "layout");
}
