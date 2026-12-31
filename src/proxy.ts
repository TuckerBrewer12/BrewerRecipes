import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, verifySession } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const memberId = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  // The login page itself sends current members home. It can't be done here: a removed member
  // still has a validly signed cookie, and only the database knows they were removed.
  if (pathname === "/login") return NextResponse.next();

  if (!memberId) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt)$).*)"],
};
