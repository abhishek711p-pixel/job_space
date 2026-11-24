import "server-only";
import { env } from "@/lib/env";

export type Email = { to: string; subject: string; text: string };

export async function sendEmail(message: Email): Promise<void> {
  if (env.NODE_ENV !== "production") {
    console.info(`[email] to ${message.to}: ${message.subject}\n${message.text}`);
    return;
  }
  throw new Error("EMAIL_NOT_CONFIGURED");
}
