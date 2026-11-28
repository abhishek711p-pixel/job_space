import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { seal, unseal } from "@/lib/auth/sealed";
import { env, sessionSecret } from "@/lib/env";
import { readProfile, type OAuthProfile } from "@/lib/auth/oauth-profile";

export type { OAuthProfile };

export type ProviderId = "google" | "linkedin";
const PROVIDER_IDS: ProviderId[] = ["google", "linkedin"];
export const PROVIDER_NAMES: Record<ProviderId, string> = {
  google: "Google",
  linkedin: "LinkedIn",
};
export const PROVIDER_ENUM = { google: "GOOGLE", linkedin: "LINKEDIN" } as const;

type ProviderConfig = {
  authorizeUrl: string;
  tokenUrl: string;
  userinfoUrl: string;
  scope: string;
  pkce: boolean;
  extraParams?: Record<string, string>;
  clientId?: string;
  clientSecret?: string;
};

function config(id: ProviderId): ProviderConfig {
  if (id === "google") {
    return {
      authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      userinfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
      scope: "openid email profile",
      pkce: true,
      extraParams: { prompt: "select_account" },
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  }
  return {
    authorizeUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    userinfoUrl: "https://api.linkedin.com/v2/userinfo",
    scope: "openid profile email",
    pkce: false,
    clientId: env.LINKEDIN_CLIENT_ID,
    clientSecret: env.LINKEDIN_CLIENT_SECRET,
  };
}

export function isProviderId(value: string): value is ProviderId {
  return (PROVIDER_IDS as string[]).includes(value);
}

export function isProviderEnabled(id: ProviderId): boolean {
  const c = config(id);
  return Boolean(c.clientId && c.clientSecret);
}

export function enabledProviders(): Record<ProviderId, boolean> {
  return { google: isProviderEnabled("google"), linkedin: isProviderEnabled("linkedin") };
}

const oauthSecret = createHash("sha256").update(`oauth:${sessionSecret}`).digest("hex");

export const STATE_COOKIE = "js_oauth_state";
export const PENDING_COOKIE = "js_oauth_pending";
export const STATE_TTL_SECONDS = 10 * 60;
export const PENDING_TTL_SECONDS = 15 * 60;

type OAuthState = { provider: ProviderId; state: string; verifier: string; next: string };

export type PendingOAuth = {
  provider: ProviderId;
  sub: string;
  email: string;
  name: string | null;
  picture?: string | null;
};

export function newState(provider: ProviderId, next: string): OAuthState {
  return {
    provider,
    next,
    state: randomBytes(24).toString("base64url"),
    verifier: randomBytes(32).toString("base64url"),
  };
}

export function redirectUri(provider: ProviderId, requestOrigin: string): string {
  const origin = (env.APP_URL ?? requestOrigin).replace(/\/$/, "");
  return `${origin}/api/auth/${provider}/callback`;
}

export function authorizeUrl(st: OAuthState, redirect: string): string {
  const c = config(st.provider);
  const params = new URLSearchParams({
    response_type: "code",
    client_id: c.clientId ?? "",
    redirect_uri: redirect,
    scope: c.scope,
    state: st.state,
    ...c.extraParams,
  });
  if (c.pkce) {
    params.set("code_challenge", createHash("sha256").update(st.verifier).digest("base64url"));
    params.set("code_challenge_method", "S256");
  }
  return `${c.authorizeUrl}?${params.toString()}`;
}

async function fetchJson(url: string, init: RequestInit): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.json();
}

export async function fetchProfile(
  st: OAuthState,
  code: string,
  redirect: string,
): Promise<OAuthProfile | null> {
  const c = config(st.provider);
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirect,
    client_id: c.clientId ?? "",
    client_secret: c.clientSecret ?? "",
  });
  if (c.pkce) body.set("code_verifier", st.verifier);

  const token = (await fetchJson(c.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
  })) as { access_token?: unknown };
  if (typeof token.access_token !== "string") throw new Error("No access token");

  const info = await fetchJson(c.userinfoUrl, {
    headers: { Authorization: `Bearer ${token.access_token}`, Accept: "application/json" },
  });
  return readProfile(info);
}

function isPending(value: unknown): value is PendingOAuth {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.provider === "string" &&
    isProviderId(v.provider) &&
    typeof v.sub === "string" &&
    typeof v.email === "string" &&
    (v.name === null || typeof v.name === "string") &&
    (v.picture === undefined || v.picture === null || typeof v.picture === "string")
  );
}

export function sealPending(pending: PendingOAuth): string {
  return seal(pending, oauthSecret, PENDING_TTL_SECONDS);
}

export async function readPendingOAuth(): Promise<PendingOAuth | null> {
  const value = unseal((await cookies()).get(PENDING_COOKIE)?.value, oauthSecret);
  return isPending(value) ? value : null;
}

export async function clearPendingOAuth(): Promise<void> {
  (await cookies()).set(PENDING_COOKIE, "", { path: "/", maxAge: 0 });
}

export function readState(token: string | undefined): OAuthState | null {
  const v = unseal(token, oauthSecret);
  if (!v || typeof v !== "object") return null;
  const s = v as Record<string, unknown>;
  if (
    typeof s.provider !== "string" ||
    !isProviderId(s.provider) ||
    typeof s.state !== "string" ||
    typeof s.verifier !== "string" ||
    typeof s.next !== "string"
  ) {
    return null;
  }
  return { provider: s.provider, state: s.state, verifier: s.verifier, next: s.next };
}

export function sealState(st: OAuthState): string {
  return seal(st, oauthSecret, STATE_TTL_SECONDS);
}
