import { timingSafeEqual } from "node:crypto";
import { NextResponse, connection, type NextRequest } from "next/server";
import {
  PENDING_COOKIE,
  PENDING_TTL_SECONDS,
  STATE_COOKIE,
  fetchProfile,
  isProviderId,
  readState,
  redirectUri,
  sealPending,
} from "@/lib/auth/oauth";
import { sessionCookie } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { findOAuthUser } from "@/lib/services/oauth";

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Google or LinkedIn sends the browser back here. Known account: signed in.
 * New person: their verified identity waits in a cookie while they add a mobile number.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  await connection();
  const { provider } = await params;
  const st = readState(req.cookies.get(STATE_COOKIE)?.value);
  const next = st?.next ?? "/";
  const secure = env.NODE_ENV === "production";

  const go = (path: string) => {
    const res = NextResponse.redirect(new URL(path, req.nextUrl.origin));
    res.cookies.set(STATE_COOKIE, "", { path: "/api/auth", maxAge: 0 });
    return res;
  };
  const fail = (error: string) => go(`/signin?next=${encodeURIComponent(next)}&error=${error}`);

  if (!isProviderId(provider) || !st || st.provider !== provider) return fail("oauth_failed");

  const q = req.nextUrl.searchParams;
  if (q.get("error")) return fail("oauth_cancelled");
  const code = q.get("code") ?? "";
  if (!code || !sameText(q.get("state") ?? "", st.state)) return fail("oauth_failed");

  let profile;
  try {
    profile = await fetchProfile(st, code, redirectUri(provider, req.nextUrl.origin));
  } catch (err) {
    console.error(`[oauth] ${provider} sign in failed:`, err);
    return fail("oauth_failed");
  }
  if (!profile) return fail("oauth_unverified");

  const found = await findOAuthUser(provider, profile);
  if (found) {
    // No name yet means the account was never finished: the sign in page asks for it.
    const res = go(
      found.hasName
        ? `/welcome?next=${encodeURIComponent(next)}`
        : `/signin?next=${encodeURIComponent(next)}`,
    );
    const cookie = sessionCookie(found.userId, found.sessionVersion);
    res.cookies.set(cookie.name, cookie.value, cookie.options);
    return res;
  }

  const res = go(`/signin?next=${encodeURIComponent(next)}`);
  res.cookies.set(PENDING_COOKIE, sealPending({ provider, ...profile }), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: PENDING_TTL_SECONDS,
  });
  return res;
}
