"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { LARGE_TEXT_COOKIE } from "@/lib/large-text";
import { nextPage } from "@/lib/sign-in/next-page";
import { normalizePhone } from "@/lib/sign-in/phone";
import { SESSION_COOKIE, SESSION_SECONDS, signSession } from "@/lib/sign-in/session";
import { db } from "@/lib/supabase";

export type SignInState = {
  phone: string;
  remember: boolean;
  problem?: "not-a-number" | "not-on-list" | "no-answer";
};

export async function signIn(_before: SignInState, form: FormData): Promise<SignInState> {
  const typed = String(form.get("phone") ?? "").slice(0, 40);
  const remember = form.get("remember") === "on";
  const phone = normalizePhone(typed);
  if (!phone) return { phone: typed, remember, problem: "not-a-number" };

  const { data: member, error } = await db()
    .from("members")
    .select("id, large_text")
    .eq("phone", phone)
    .is("removed_at", null)
    .maybeSingle();
  if (error) {
    console.error("Sign-in couldn't read the family list:", error.message);
    return { phone: typed, remember, problem: "no-answer" };
  }
  if (!member) return { phone: typed, remember, problem: "not-on-list" };

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession(member.id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: remember ? SESSION_SECONDS : undefined,
  });
  jar.set(LARGE_TEXT_COOKIE, member.large_text ? "1" : "0", { sameSite: "lax", path: "/", maxAge: SESSION_SECONDS });
  redirect(nextPage(form.get("next")));
}
