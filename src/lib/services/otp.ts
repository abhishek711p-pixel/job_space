import "server-only";
import { prisma } from "@/lib/db";
import { sessionSecret } from "@/lib/env";
import { sendOtpSms } from "@/lib/sms";
import {
  generateOtp,
  hashOtp,
  OTP_MAX_ATTEMPTS,
  OTP_MAX_PER_HOUR,
  OTP_RESEND_SECONDS,
  OTP_TTL_SECONDS,
  otpMatches,
} from "@/lib/auth/token";

type Fail = { ok: false; error: string; retryInSeconds?: number };

type RequestOtpResult = { ok: true; resendInSeconds: number; code: string } | Fail;

export async function requestOtp(phone: string): Promise<RequestOtpResult> {
  const reserved = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${phone}`}))`;
    const now = Date.now();
    const hourAgo = new Date(now - 60 * 60 * 1000);

    const [latest, sentLastHour] = await Promise.all([
      tx.otpCode.findFirst({
        where: { phone },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      }),
      tx.otpCode.count({ where: { phone, createdAt: { gte: hourAgo } } }),
    ]);

    if (latest) {
      const wait = OTP_RESEND_SECONDS - Math.floor((now - latest.createdAt.getTime()) / 1000);
      if (wait > 0) {
        return {
          ok: false as const,
          error: `Please wait ${wait}s before asking for a new code.`,
          retryInSeconds: wait,
        };
      }
    }
    if (sentLastHour >= OTP_MAX_PER_HOUR) {
      return { ok: false as const, error: "Too many codes for this number. Try again in an hour." };
    }

    const code = generateOtp();
    await tx.otpCode.create({
      data: {
        phone,
        codeHash: hashOtp(phone, code, sessionSecret),
        expiresAt: new Date(now + OTP_TTL_SECONDS * 1000),
      },
    });

    return { ok: true as const, code };
  });
  if (!reserved.ok) return reserved;
  const { code } = reserved;

  try {
    await sendOtpSms(phone, code);
  } catch {
    return { ok: false, error: "We couldn't send a code right now. Please try again in a bit." };
  }
  return { ok: true, resendInSeconds: OTP_RESEND_SECONDS, code };
}

type VerifyOtpResult =
  { ok: true; userId: string; sessionVersion: number; isNew: boolean; hasName: boolean } | Fail;

export async function verifyOtp(phone: string, code: string): Promise<VerifyOtpResult> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${phone}`}))`;
    const record = await tx.otpCode.findFirst({
      where: { phone },
      orderBy: { createdAt: "desc" },
    });

    if (!record || record.consumedAt || record.expiresAt.getTime() <= Date.now()) {
      return { ok: false as const, error: "That code has expired. Send a new one." };
    }
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      return { ok: false as const, error: "Too many wrong tries. Send a new code." };
    }

    if (!otpMatches(phone, code, record.codeHash, sessionSecret)) {
      const updated = await tx.otpCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
        select: { attempts: true },
      });
      const left = OTP_MAX_ATTEMPTS - updated.attempts;
      return {
        ok: false as const,
        error:
          left > 0
            ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.`
            : "Too many wrong tries. Send a new code.",
      };
    }

    const used = await tx.otpCode.updateMany({
      where: { id: record.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (used.count !== 1) return { ok: false as const, error: "That code was already used. Send a new one." };

    const existing = await tx.user.findUnique({ where: { phone }, select: { id: true } });
    const user = await tx.user.upsert({
      where: { phone },
      create: { phone, phoneVerifiedAt: new Date() },
      update: { phoneVerifiedAt: new Date() },
      select: { id: true, sessionVersion: true, name: true },
    });

    return {
      ok: true as const,
      userId: user.id,
      sessionVersion: user.sessionVersion,
      isNew: !existing,
      hasName: Boolean(user.name),
    };
  });
}
