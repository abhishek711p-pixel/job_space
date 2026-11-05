import "server-only";
import { env } from "@/lib/env";

/**
 * Sends the sign in code. No SMS provider is connected yet, so in development the
 * code is logged and shown on screen. In production this refuses rather than
 * pretending a message went out.
 */
export async function sendOtpSms(phone: string, code: string): Promise<void> {
  if (env.NODE_ENV !== "production") {
    console.info(`[sign in] code for ${phone}: ${code}`);
    return;
  }
  throw new Error("SMS_NOT_CONFIGURED");
}
