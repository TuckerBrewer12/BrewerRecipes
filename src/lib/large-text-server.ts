import "server-only";

import { cookies } from "next/headers";

import { LARGE_TEXT_COOKIE } from "@/lib/large-text";

export async function wantsLargeText() {
  return (await cookies()).get(LARGE_TEXT_COOKIE)?.value === "1";
}
