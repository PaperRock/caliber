import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "@/lib/session";

const publicPaths = ["/login", "/register"];

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublicPath = publicPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const sessionCookie = req.cookies.get("session")?.value;
  const session = await decrypt(sessionCookie);

  if (!isPublicPath && !session?.userId) {
    const url = new URL("/login", req.nextUrl);
    if (pathname !== "/") {
      url.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(url);
  }

  if (isPublicPath && session?.userId) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};