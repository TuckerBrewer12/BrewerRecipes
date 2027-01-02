"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { LARGE_TEXT_COOKIE } from "@/lib/large-text";
import { nextPage } from "@/lib/sign-in/next-page";
import { normalizePhone } from "@/lib/sign-in/phone";
import { SESSION_COOKIE, SESSION_SECONDS, signSession } from "@/lib/sign-in/session";
import { scramble, visitorAddress } from "@/lib/sign-in/visitor";
import { db } from "@/lib/supabase";

export type SignInState = {
  phone: string;
  remember: boolean;
  /** Only for a member who has a password. */
  askPassword?: boolean;
  problem?: "not-a-number" | "not-on-list" | "wrong-password" | "too-many-tries" | "no-answer";
};

export async function signIn(before: SignInState, form: FormData): Promise<SignInState> {
  const typed = String(form.get("phone") ?? "").slice(0, 40);
  const remember = form.get("remember") === "on";
  const password = String(form.get("password") ?? "").slice(0, 200);
  const askPassword = before.askPassword;
  const phone = normalizePhone(typed);
  if (!phone) return { phone: typed, remember, problem: "not-a-number" };

  const visitor = visitorAddress((await headers()).get("x-forwarded-for"));
  const { data, error } = await db().rpc("sign_in", {
    p_phone: phone,
    p_visitor: scramble(visitor),
    p_number: scramble(password ? `${phone}:${password}` : phone),
    p_password: password || undefined,
  });
  if (error) {
    console.error("Sign-in couldn't read the family list:", error.message);
    return { phone: typed, remember, askPassword, problem: "no-answer" };
  }
  const answer = data as { blocked: boolean; password?: "needed" | "wrong"; memberId?: string; largeText?: boolean };
  const { blocked, memberId, largeText } = answer;
  if (blocked) return { phone: typed, remember, askPassword, problem: "too-many-tries" };
  if (answer.password === "needed") return { phone: typed, remember, askPassword: true };
  if (answer.password === "wrong") return { phone: typed, remember, askPassword: true, problem: "wrong-password" };
  if (!memberId) return { phone: typed, remember, problem: "not-on-list" };

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession(memberId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: remember ? SESSION_SECONDS : undefined,
  });
  jar.set(LARGE_TEXT_COOKIE, largeText ? "1" : "0", { sameSite: "lax", path: "/", maxAge: SESSION_SECONDS });
  redirect(nextPage(form.get("next")));
}
