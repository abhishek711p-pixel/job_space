import "server-only";
import { env } from "@/lib/env";

export type Email = { to: string; subject: string; text: string };

/**
 * Sends an email. No email provider is connected yet, so in development the
 * message is logged. In production this throws rather than pretending it went out;
 * callers show the link on screen as a fallback.
 */
export async function sendEmail(message: Email): Promise<void> {
  if (env.NODE_ENV !== "production") {
    console.info(`[email] to ${message.to}: ${message.subject}\n${message.text}`);
    return;
  }
  throw new Error("EMAIL_NOT_CONFIGURED");
}
