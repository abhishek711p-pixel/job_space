"use server";

import { revalidatePath, updateTag } from "next/cache";
import { assertAdmin } from "@/lib/admin/auth";
import { prisma } from "@/lib/db";
import { ADMIN_DASHBOARD_CACHE_TAG } from "@/lib/services/admin-jobs";
import { JOBS_CACHE_TAG } from "@/lib/services/job-scope";

export async function deleteLearnerAction(id: string): Promise<{ error?: string }> {
  await assertAdmin();
  if (typeof id !== "string" || !id || id.length > 100) {
    return { error: "Invalid learner." };
  }

  try {
    const deleted = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id },
        select: { phone: true, bookings: { select: { id: true } } },
      });
      if (!user) return true;

      const result = await tx.user.deleteMany({ where: { id, NOT: { roles: { has: "ADMIN" } } } });
      if (result.count === 0) return false;

      // Foreign keys cascade the account's records. OTP and rate-limit rows have no user FK.
      await tx.otpCode.deleteMany({
        where: {
          OR: [
            { phone: { startsWith: `email:${id}:` } },
            ...(user.phone ? [{ phone: user.phone }] : []),
          ],
        },
      });
      const accountLimits = [
        "resume", "apply", "booking", "email", "coding", "email-code", "otp-verify", "prefs", "photo",
      ].map((scope) => `${scope}:${id}`);
      const bookingLimits = user.bookings.flatMap(({ id: bookingId }) => [
        `testlink:${bookingId}`, `resultcheck:${bookingId}`,
      ]);
      await tx.rateLimit.deleteMany({ where: { key: { in: [...accountLimits, ...bookingLimits] } } });
      return true;
    });
    if (!deleted) return { error: "Admin accounts can't be deleted here." };
  } catch {
    return { error: "Could not delete this learner. Try again." };
  }

  updateTag(ADMIN_DASHBOARD_CACHE_TAG);
  updateTag(JOBS_CACHE_TAG);
  revalidatePath("/admin", "layout");
  return {};
}
