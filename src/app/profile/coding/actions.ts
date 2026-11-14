"use server";

import { after } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { showDevOtp } from "@/lib/env";
import { hitRateLimit, LIMITS, retryText } from "@/lib/rate-limit";
import {
  CODING_SITES,
  readCodingLink,
  type CodingLinks,
  type CodingSite,
} from "@/lib/lineupx/links";
import { runCodingSync, saveCodingLinks } from "@/lib/services/coding";
import { requestEmailCode, verifyEmailCode } from "@/lib/services/email-verify";
import { OTP_LENGTH } from "@/lib/auth/token";

export type SaveCodingResult =
  { ok: true } | { ok: false; error: string; fieldErrors?: Partial<Record<CodingSite, string>> };

export async function saveCodingLinksAction(
  input: Partial<Record<CodingSite, string>>,
): Promise<SaveCodingResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };

  const limited = await hitRateLimit(`coding:${user.id}`, LIMITS.codingSavePerUser);
  if (!limited.ok)
    return { ok: false, error: `Too many saves. ${retryText(limited.retryInSeconds)}` };

  const usernames: CodingLinks = {};
  const fieldErrors: Partial<Record<CodingSite, string>> = {};
  for (const site of CODING_SITES) {
    const check = readCodingLink(site, String(input?.[site] ?? "").slice(0, 300));
    if (check.ok) usernames[site] = check.username;
    else fieldErrors[site] = check.error;
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Check the highlighted links.", fieldErrors };
  }

  await saveCodingLinks(user.id, usernames);
  // Send right after the response, so the learner doesn't wait up to 50 s for LineupX.
  // The scheduled job picks up anything this misses.
  after(() => runCodingSync({ maxMs: 55_000 }).catch((e) => console.error("[lineupx]", e)));
  return { ok: true };
}

export type EmailCodeActionResult = { ok: true; devCode?: string } | { ok: false; error: string };

export async function sendEmailCodeAction(rawEmail: string): Promise<EmailCodeActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };
  const email = z.email().safeParse(
    String(rawEmail ?? "")
      .trim()
      .toLowerCase(),
  );
  if (!email.success) return { ok: false, error: "Enter a valid email address." };

  const limited = await hitRateLimit(`email-code:${user.id}`, LIMITS.emailPerUser);
  if (!limited.ok)
    return { ok: false, error: `Too many codes. ${retryText(limited.retryInSeconds)}` };

  const result = await requestEmailCode(user.id, email.data);
  if (!result.ok) return result;
  return { ok: true, ...(showDevOtp ? { devCode: result.code } : {}) };
}

export async function verifyEmailCodeAction(
  rawEmail: string,
  rawCode: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Your session ended. Sign in again." };
  const email = z.email().safeParse(
    String(rawEmail ?? "")
      .trim()
      .toLowerCase(),
  );
  const code = String(rawCode ?? "").trim();
  if (!email.success || !new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code)) {
    return { ok: false, error: `Enter the ${OTP_LENGTH}-digit code.` };
  }
  const limited = await hitRateLimit(`otp-verify:${user.id}`, LIMITS.otpVerifyPerIp);
  if (!limited.ok)
    return { ok: false, error: `Too many tries. ${retryText(limited.retryInSeconds)}` };

  const result = await verifyEmailCode(user.id, email.data, code);
  if (result.ok) {
    after(() => runCodingSync({ maxMs: 55_000 }).catch((e) => console.error("[lineupx]", e)));
  }
  return result;
}
