import "server-only";

import { cookies } from "next/headers";

import { LARGE_TEXT_COOKIE } from "@/lib/large-text";
import { getCurrentMember } from "@/lib/sign-in/current-member";

// The cookie covers the sign-in page, and the error page when the database is down.
export async function wantsLargeText() {
  const member = await getCurrentMember().catch(() => null);
  if (member) return member.largeText;
  return (await cookies()).get(LARGE_TEXT_COOKIE)?.value === "1";
}
