import "server-only";
import { env, showTestOtp } from "@/lib/env";

export async function sendOtpSms(phone: string, code: string): Promise<void> {
  if (env.NODE_ENV !== "production") {
    console.info(`[sign in] code for ${phone}: ${code}`);
    return;
  }
  if (showTestOtp) return;
  throw new Error("SMS_NOT_CONFIGURED");
}
