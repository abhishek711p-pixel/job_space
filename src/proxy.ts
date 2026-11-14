import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, SESSION_COOKIE } from "@/lib/auth/cookie";

/**
 * Quick redirect for signed out visitors, before the page renders.
 * It only checks that a session cookie exists; each page still verifies it on the server.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Admin: its own sign in page and cookie, separate from learners.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login" || request.cookies.has(ADMIN_COOKIE)) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/signin";
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Passport is not here: signed out visitors see the sample passport there instead.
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
