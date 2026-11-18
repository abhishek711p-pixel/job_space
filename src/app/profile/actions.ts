"use server";

import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";
import { hitRateLimit, LIMITS } from "@/lib/rate-limit";

/*
 * Preferences on the Me page. Both are saved on the account, so they follow the
 * learner to every device. Data saver is not here: it is per device (src/lib/data-saver.ts).
 */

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
