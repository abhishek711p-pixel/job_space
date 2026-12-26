import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { env, sessionSecret, showTestOtp } from "@/lib/env";
import { emailEnabled, sendEmail } from "@/lib/email";
import {
  generateOtp,
  hashOtp,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_SECONDS,
  OTP_TTL_SECONDS,
  otpMatches,
} from "@/lib/auth/token";

function codeKey(userId: string, email: string): string {
  return `email:${userId}:${email}`;
}

type EmailCodeResult = { ok: true; devCode?: string } | { ok: false; error: string };

export async function requestEmailCode(userId: string, email: string): Promise<EmailCodeResult> {
  if (!showTestOtp && !emailEnabled && env.NODE_ENV === "production")
    return {
      ok: false,
      error: "Email delivery is currently unavailable. Try again later or sign in with Google.",
    };
  const key = codeKey(userId, email);
  const taken = await prisma.user.findFirst({
    where: { email, NOT: { id: userId } },
    select: { id: true },
  });
  if (taken) return { ok: false, error: "This email is already used by another account." };

  const reserved = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${key}`}))`;
    const latest = await tx.otpCode.findFirst({
      where: { phone: key },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (latest) {
      const wait =
        OTP_RESEND_SECONDS - Math.floor((Date.now() - latest.createdAt.getTime()) / 1000);
      if (wait > 0)
        return { ok: false as const, error: `Please wait ${wait}s before asking for a new code.` };
    }

    const code = generateOtp();
    await tx.otpCode.create({
      data: {
        phone: key,
        codeHash: hashOtp(key, code, sessionSecret),
        expiresAt: new Date(Date.now() + OTP_TTL_SECONDS * 1000),
      },
    });
    return { ok: true as const, code };
  });
  if (!reserved.ok) return reserved;
  const { code } = reserved;
  if (showTestOtp) return { ok: true, devCode: code };
  let delivery: Awaited<ReturnType<typeof sendEmail>>;
  try {
    delivery = await sendEmail({
      to: email,
      subject: `${code} is your Job Space email code`,
      text: `Your code is ${code}. It expires in 10 minutes. If you didn't ask for it, ignore this email.`,
    });
  } catch (err) {
    console.warn("[email] code not sent", err);
    return {
      ok: false,
      error:
        "We couldn't send the email. Try again, or sign in with Google to use your Google email.",
    };
  }
  return {
    ok: true,
    ...(delivery === "logged" && env.NODE_ENV !== "production" ? { devCode: code } : {}),
  };
}

export async function verifyEmailCode(
  userId: string,
  email: string,
  code: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = codeKey(userId, email);
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${key}`}))`;
      const record = await tx.otpCode.findFirst({
        where: { phone: key },
        orderBy: { createdAt: "desc" },
      });
      if (!record || record.consumedAt || record.expiresAt.getTime() <= Date.now()) {
        return { ok: false as const, error: "That code has expired. Send a new one." };
      }
      if (record.attempts >= OTP_MAX_ATTEMPTS) {
        return { ok: false as const, error: "Too many wrong tries. Send a new code." };
      }
      if (!otpMatches(key, code, record.codeHash, sessionSecret)) {
        await tx.otpCode.update({
          where: { id: record.id },
          data: { attempts: { increment: 1 } },
        });
        return { ok: false as const, error: "That code isn't right." };
      }
      const used = await tx.otpCode.updateMany({
        where: { id: record.id, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      if (used.count !== 1)
        return { ok: false as const, error: "That code was already used. Send a new one." };

      await tx.user.update({
        where: { id: userId },
        data: { email, emailVerifiedAt: new Date() },
      });
      await tx.learnerProfile.updateMany({
        where: { userId, NOT: { codingLinks: { equals: {} } } },
        data: { codingQueued: true, codingNextTryAt: null },
      });
      return { ok: true as const };
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")
      return { ok: false, error: "This email is already used by another account." };
    throw err;
  }
}
