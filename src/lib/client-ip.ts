import "server-only";
import { headers } from "next/headers";
import { env } from "@/lib/env";
import { pickForwardedIp } from "@/lib/forwarded-ip";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return pickForwardedIp(h.get("x-forwarded-for"), env.TRUSTED_PROXY_HOPS) ?? "unknown";
}
