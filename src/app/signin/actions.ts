"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { clientIp } from "@/lib/client-ip";
import { hitRateLimit, LIMITS, retryText } from "@/lib/rate-limit";
import { showDevOtp } from "@/lib/env";
import { normalizeIndianMobile } from "@/lib/auth/phone";
import { endSession, getSessionUser, startSession } from "@/lib/auth/session";
import { requestOtp, verifyOtp } from "@/lib/services/otp";
import { clearPendingOAuth, readPendingOAuth } from "@/lib/auth/oauth";
import { linkPendingOAuth } from "@/lib/services/oauth";
import { accountDetailsSchema, type AccountDetails } from "@/lib/validators/account";
import { OTP_LENGTH } from "@/lib/auth/token";

type Fail = { ok: false; error: string; retryInSeconds?: number };

export type SendCodeResult =
  { ok: true; phone: string; resendInSeconds: number; devCode?: string } | Fail;

export async function sendCodeAction(rawPhone: string): Promise<SendCodeResult> {
  const phone = normalizeIndianMobile(String(rawPhone ?? ""));
  if (!phone) return { ok: false, error: "Enter a valid 10 digit Indian mobile number." };

  const limited = await hitRateLimit(`otp-send:${await clientIp()}`, LIMITS.otpSendPerIp);
  if (!limited.ok) {
    return {
      ok: false,
      error: `Too many codes from this network. ${retryText(limited.retryInSeconds)}`,
      retryInSeconds: limited.retryInSeconds,
    };
  }

  const result = await requestOtp(phone);
  if (!result.ok) return result;
  return {
    ok: true,
    phone,
    resendInSeconds: result.resendInSeconds,
    ...(showDevOtp ? { devCode: result.code } : {}),
  };
}

export type VerifyCodeResult = { ok: true; needsDetails: boolean } | Fail;

const codeSchema = z.string().regex(new RegExp(`^\\d{${OTP_LENGTH}}$`));

export async function verifyCodeAction(
  rawPhone: string,
  rawCode: string,
): Promise<VerifyCodeResult> {
  const phone = normalizeIndianMobile(String(rawPhone ?? ""));
  const code = codeSchema.safeParse(String(rawCode ?? "").trim());
  if (!phone) return { ok: false, error: "Enter a valid mobile number." };
  if (!code.success) return { ok: false, error: `Enter the ${OTP_LENGTH}-digit code.` };

  const limited = await hitRateLimit(`otp-verify:${await clientIp()}`, LIMITS.otpVerifyPerIp);
  if (!limited.ok) {
    return {
      ok: false,
      error: `Too many tries from this network. ${retryText(limited.retryInSeconds)}`,
    };
  }

  const result = await verifyOtp(phone, code.data);
  if (!result.ok) return result;

  // Came from Google or LinkedIn: link that identity now that the number is verified.
  const pending = await readPendingOAuth();
  if (pending) {
    await linkPendingOAuth(result.userId, pending);
    await clearPendingOAuth();
  }

  await startSession(result.userId, result.sessionVersion);
  return { ok: true, needsDetails: !result.hasName };
}

/** "Use another way" after connecting Google or LinkedIn. */
export async function cancelOAuthAction(): Promise<void> {
  await clearPendingOAuth();
}

export type SaveDetailsResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Partial<Record<keyof AccountDetails, string>> };

export async function saveDetailsAction(input: AccountDetails): Promise<SaveDetailsResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };

  const parsed = accountDetailsSchema.safeParse(input);
  if (!parsed.success) {
    const flat = z.flattenError(parsed.error).fieldErrors;
    const fieldErrors = Object.fromEntries(
      Object.entries(flat).map(([key, messages]) => [key, messages?.[0]]),
    ) as Partial<Record<keyof AccountDetails, string>>;
    return { ok: false, error: "Check the highlighted fields.", fieldErrors };
  }

  const { email, college, gradYear, ...rest } = parsed.data;
  const student = rest.careerStage === "STUDENT";
  try {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...rest,
        email,
        college: student ? (college ?? null) : null,
        gradYear: student ? (gradYear ?? null) : null,
        // A changed email needs verifying again.
        ...(email !== user.email ? { emailVerifiedAt: null } : {}),
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return {
        ok: false,
        error: "Check the highlighted fields.",
        fieldErrors: { email: "This email is already used by another account." },
      };
    }
    throw err;
  }
  return { ok: true };
}

export async function setWhatsappAction(on: boolean): Promise<{ ok: boolean }> {
  const user = await getSessionUser();
  if (!user) return { ok: false };
  if (!(await hitRateLimit(`prefs:${user.id}`, LIMITS.prefsPerUser)).ok) return { ok: false };
  await prisma.user.update({ where: { id: user.id }, data: { whatsappOptIn: Boolean(on) } });
  return { ok: true };
}

/** Saves dark mode on the account so the learner's other devices match. */
export async function setThemeAction(theme: unknown): Promise<{ ok: boolean }> {
  if (theme !== "LIGHT" && theme !== "DARK") return { ok: false };
  const user = await getSessionUser();
  if (!user) return { ok: false };
  if (user.theme === theme) return { ok: true };
  if (!(await hitRateLimit(`prefs:${user.id}`, LIMITS.prefsPerUser)).ok) return { ok: false };
  await prisma.user.update({ where: { id: user.id }, data: { theme } });
  return { ok: true };
}

export async function signOutAction(): Promise<void> {
  await endSession();
  redirect("/");
}
