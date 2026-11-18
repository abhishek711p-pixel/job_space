import "server-only";
import { headers } from "next/headers";
import { env } from "@/lib/env";
import { pickForwardedIp } from "@/lib/forwarded-ip";

/**
 * The caller's IP, for per-IP rate limits. Read from X-Forwarded-For, trusting only
 * the entries our own proxies added (TRUSTED_PROXY_HOPS). Visitors can send their
 * own X-Forwarded-For or X-Real-IP, so neither is taken at face value.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return pickForwardedIp(h.get("x-forwarded-for"), env.TRUSTED_PROXY_HOPS) ?? "unknown";
}
