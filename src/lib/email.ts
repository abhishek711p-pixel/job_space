import "server-only";
import type { Transporter } from "nodemailer";
import { env } from "@/lib/env";

export type Email = {
  to: string;
  subject: string;
  text: string;
  /** An iCalendar invitation; the recipient's mail service adds it to their calendar. */
  icalEvent?: { method: "REQUEST" | "CANCEL"; content: string; filename?: string };
};

/** The bare address of EMAIL_FROM ("Job Space <hello@x.in>" → "hello@x.in"). */
export function senderAddress(): string | null {
  const from = env.EMAIL_FROM;
  if (!from) return null;
  return from.match(/<([^>]+)>/)?.[1]?.trim() ?? from.trim();
}

// "logged" means no SMTP server is set, so the email was only printed (development).
export type EmailOutcome = "sent" | "logged";

// Pages only offer or promise an email when it can really be sent.
export const emailEnabled = Boolean(env.SMTP_HOST && env.EMAIL_FROM);

let transport: Transporter | null = null;

async function smtp(): Promise<Transporter | null> {
  if (!env.SMTP_HOST || !env.EMAIL_FROM) return null;
  if (!transport) {
    const { createTransport } = await import("nodemailer");
    transport = createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      pool: true,
      maxConnections: 5,
      connectionTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transport;
}

export async function sendEmail(message: Email): Promise<EmailOutcome> {
  const mailer = await smtp();
  if (mailer) {
    await mailer.sendMail({ from: env.EMAIL_FROM, ...message });
    return "sent";
  }
  if (env.NODE_ENV !== "production") {
    console.info(`[email] to ${message.to}: ${message.subject}\n${message.text}`);
    return "logged";
  }
  throw new Error("EMAIL_NOT_CONFIGURED");
}
