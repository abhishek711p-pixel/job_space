import { timingSafeEqual } from "node:crypto";
import { NextResponse, connection, type NextRequest } from "next/server";
import {
  PENDING_COOKIE,
  STATE_COOKIE,
  fetchProfile,
  isProviderId,
  readState,
  redirectUri,
} from "@/lib/auth/oauth";
import { sessionCookie } from "@/lib/auth/session";
import { SIGNED_IN_HOME } from "@/lib/auth/next-path";
import { env } from "@/lib/env";
import { createOAuthUser, findOAuthUser } from "@/lib/services/oauth";

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  await connection();
  const { provider } = await params;
  const st = readState(req.cookies.get(STATE_COOKIE)?.value);
  const next = st?.next ?? SIGNED_IN_HOME;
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

  // Signed in with Google or LinkedIn: no mobile number step. A new account goes
  // through /welcome to adding the resume, the same as after a phone sign-in.
  let user;
  try {
    user = (await findOAuthUser(provider, profile)) ?? (await createOAuthUser(provider, profile));
  } catch (err) {
    // A database problem (for example a migration not yet applied) must not end
    // on a blank error page: say so in the log and send them back to sign in.
    console.error(`[oauth] ${provider} account lookup failed:`, err);
    return fail("oauth_failed");
  }
  const res = go(
    user.hasName
      ? `/welcome?next=${encodeURIComponent(next)}`
      : `/signin?next=${encodeURIComponent(next)}`,
  );
  const cookie = sessionCookie(user.userId, user.sessionVersion);
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  // Drop any half-finished sign-in left from before this change.
  res.cookies.set(PENDING_COOKIE, "", { path: "/", maxAge: 0, httpOnly: true, secure });
  return res;
}
