import "server-only";
import { headers } from "next/headers";

/**
 * The caller's IP. Behind an AWS load balancer or CloudFront the real address is
 * the first entry of X-Forwarded-For. Only trust this when the app is reachable
 * through the load balancer alone, as it will be on AWS.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}
