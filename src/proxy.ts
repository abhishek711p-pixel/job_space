import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, SESSION_COOKIE } from "@/lib/auth/cookie";
import { applySignInBack } from "@/lib/auth/next-path";

import { prismaRead } from "@/lib/db";
import { PUBLIC_JOB_WHERE } from "@/lib/services/job-scope";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Next can stream a 200 before notFound() runs. Check only document requests
  // for a single listing, leaving client navigation and prefetches to the page.
  const listing = pathname.match(/^\/jobs\/([^/]+)\/?$/);
  if (listing) {
    if (request.headers.has("rsc") || !["GET", "HEAD"].includes(request.method)) {
      return NextResponse.next();
    }
    let id: string;
    try {
      id = decodeURIComponent(listing[1]);
    } catch {
      return new NextResponse(null, { status: 400 });
    }
    const job = await prismaRead.job.findFirst({
      where: {
        ...PUBLIC_JOB_WHERE,
        OR: [{ id }, { slug: id }],
        AND: [{ OR: [{ deadline: null }, { deadline: { gt: new Date() } }] }],
      },
      select: { id: true },
    });
    if (job) return NextResponse.next();
    return NextResponse.rewrite(new URL("/_missing-job", request.url), { status: 404 });
  }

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
  // Apply tapped while signed out: sign in, then back to the page the button was on.
  const applyJob = pathname.match(/^\/jobs\/([^/]+)\/apply\/?$/)?.[1];
  const target = applyJob
    ? applySignInBack(applyJob, request.nextUrl.searchParams.get("from") ?? undefined)
    : pathname + search;
  url.pathname = "/signin";
  url.search = target === "/" ? "" : `?next=${encodeURIComponent(target)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/applications/:path*",
    "/qualification",
    "/profile/:path*",
    "/jobs/:id",
    "/jobs/:id/book",
    "/jobs/:id/apply",
    "/jobs/:id/apply/:path*",
    "/qualify/:path*",
    "/welcome",
    "/admin",
    "/admin/:path*",
  ],
};
