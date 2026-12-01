import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, SESSION_COOKIE } from "@/lib/auth/cookie";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login" || request.cookies.has(ADMIN_COOKIE)) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    const target = pathname + search;
    url.pathname = "/admin/login";
    url.search = target === "/admin" ? "" : `?next=${encodeURIComponent(target)}`;
    return NextResponse.redirect(url);
  }

  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const url = request.nextUrl.clone();
  const target = pathname + search;
  url.pathname = "/signin";
  url.search = target === "/" ? "" : `?next=${encodeURIComponent(target)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/applications/:path*",
    "/qualification",
    "/profile/:path*",
    "/jobs/:id/apply",
    "/jobs/:id/apply/:path*",
    "/qualify/:path*",
    "/welcome",
    "/admin",
    "/admin/:path*",
  ],
};
