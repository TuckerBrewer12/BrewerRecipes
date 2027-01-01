"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { normalizePhone } from "@/lib/phone";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";
import { db } from "@/lib/supabase";

export type LoginState = { title?: string; error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  if (!phone) return { title: "Check the number", error: "Enter your full phone number. Outside the US, start with + and the country code." };

  const { data: member, error } = await db()
    .from("members")
    .select("id")
    .eq("phone", phone)
    .is("removed_at", null)
    .maybeSingle();

  if (error) {
    console.error("login lookup failed", error);
    return { error: "Something went wrong on our side. Try again in a minute." };
  }
  if (!member) return { title: "We do not know that number", error: "Check it below. If it is right, ask the person who shared this app to add you." };

  const jar = await cookies();
  const remember = formData.get("remember") === "on";
  // Without "keep me signed in", the cookie ends with the browser and the token within a week.
  jar.set(SESSION_COOKIE, await signSession(member.id, remember ? undefined : 60 * 60 * 24 * 7), {
    ...sessionCookieOptions,
    maxAge: remember ? sessionCookieOptions.maxAge : undefined,
  });
  redirect("/");
}
