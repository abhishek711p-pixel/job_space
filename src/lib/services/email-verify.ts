import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { sessionSecret } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import {
  generateOtp,
  hashOtp,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_SECONDS,
  OTP_TTL_SECONDS,
  otpMatches,
} from "@/lib/auth/token";

/**
 * Email check with a 6 digit code. Codes live in OtpCode like sign in codes, under
 * the key "email:<user>:<address>", so a code only works for that user and address.
 */
function codeKey(userId: string, email: string): string {
  return `email:${userId}:${email}`;
}

export type EmailCodeResult = { ok: true; code: string } | { ok: false; error: string };

export async function requestEmailCode(userId: string, email: string): Promise<EmailCodeResult> {
  const key = codeKey(userId, email);
  const taken = await prisma.user.findFirst({
    where: { email, NOT: { id: userId } },
    select: { id: true },
  });
  if (taken) return { ok: false, error: "This email is already used by another account." };

  const latest = await prisma.otpCode.findFirst({
    where: { phone: key },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (latest) {
    const wait = OTP_RESEND_SECONDS - Math.floor((Date.now() - latest.createdAt.getTime()) / 1000);
    if (wait > 0) return { ok: false, error: `Please wait ${wait}s before asking for a new code.` };
  }

  const code = generateOtp();
  await prisma.otpCode.create({
    data: {
      phone: key,
      codeHash: hashOtp(key, code, sessionSecret),
      expiresAt: new Date(Date.now() + OTP_TTL_SECONDS * 1000),
    },
  });
  try {
    await sendEmail({
      to: email,
      subject: `${code} is your Job Space email code`,
      text: `Your code is ${code}. It expires in 10 minutes. If you didn't ask for it, ignore this email.`,
    });
  } catch {
    return {
      ok: false,
      error: "We can't send emails yet. Sign in with Google to use your Google email.",
    };
  }
  return { ok: true, code };
}

export async function verifyEmailCode(
  userId: string,
  email: string,
  code: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = codeKey(userId, email);
  const record = await prisma.otpCode.findFirst({
    where: { phone: key, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!record || record.expiresAt.getTime() <= Date.now()) {
    return { ok: false, error: "That code has expired. Send a new one." };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    return { ok: false, error: "Too many wrong tries. Send a new code." };
  }
  if (!otpMatches(key, code, record.codeHash, sessionSecret)) {
    await prisma.otpCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    return { ok: false, error: "That code isn't right." };
  }
  const used = await prisma.otpCode.updateMany({
    where: { id: record.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (used.count !== 1) return { ok: false, error: "That code was already used. Send a new one." };

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { email, emailVerifiedAt: new Date() },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, error: "This email is already used by another account." };
    }
    throw err;
  }
  // Links saved before the email was verified can go to LineupX now.
  await prisma.learnerProfile.updateMany({
    where: { userId, NOT: { codingLinks: { equals: {} } } },
    data: { codingQueued: true, codingNextTryAt: null },
  });
  return { ok: true };
}
