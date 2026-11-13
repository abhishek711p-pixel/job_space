import { NextResponse, connection, type NextRequest } from "next/server";
import {
  STATE_COOKIE,
  STATE_TTL_SECONDS,
  authorizeUrl,
  isProviderEnabled,
  isProviderId,
  newState,
  redirectUri,
  sealState,
} from "@/lib/auth/oauth";
import { safeNextPath } from "@/lib/auth/next-path";
import { clientIp } from "@/lib/client-ip";
import { env } from "@/lib/env";
import { hitRateLimit, LIMITS } from "@/lib/rate-limit";

/** Starts Google or LinkedIn sign in: remembers state in a cookie, then goes to the provider. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  await connection();
  const { provider } = await params;
  const next = safeNextPath(req.nextUrl.searchParams.get("next"));
  const back = (error: string) =>
    NextResponse.redirect(
      new URL(`/signin?next=${encodeURIComponent(next)}&error=${error}`, req.nextUrl.origin),
    );

  if (!isProviderId(provider) || !isProviderEnabled(provider)) return back("oauth_unavailable");

  const limit = await hitRateLimit(`oauth-start:ip:${await clientIp()}`, LIMITS.oauthStartPerIp);
  if (!limit.ok) return back("oauth_busy");

  const st = newState(provider, next);
  const res = NextResponse.redirect(authorizeUrl(st, redirectUri(provider, req.nextUrl.origin)));
  res.cookies.set(STATE_COOKIE, sealState(st), {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    // Lax: the provider sends the browser back with a top level GET, which carries it.
    sameSite: "lax",
    path: "/api/auth",
    maxAge: STATE_TTL_SECONDS,
  });
  return res;
}
