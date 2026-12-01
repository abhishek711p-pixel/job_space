"use server";

import { revalidatePath, updateTag } from "next/cache";
import { assertAdmin } from "@/lib/admin/auth";
import { ADMIN_DASHBOARD_CACHE_TAG } from "@/lib/services/admin-jobs";
import { declareResult } from "@/lib/services/qualify";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { passMarkLabel } from "@/lib/constants";

export type ResultFormState = { ok?: boolean; message?: string };

export async function declareResultAction(
  _prev: ResultFormState,
  formData: FormData,
): Promise<ResultFormState> {
  await assertAdmin();
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!bookingId) return { message: "Missing booking." };

  const cms = await getPublishedCmsConfig();
  const areaLabels = cms.rules.areaLabels;

  let outcome: { absent: true } | { areas: number[] };
  if (formData.get("absent") === "1") {
    outcome = { absent: true };
  } else {
    const areas: number[] = [];
    for (let i = 0; i < areaLabels.length; i++) {
      const raw = String(formData.get(`area${i}`) ?? "").trim();
      const value = Number(raw);
      if (raw === "" || !Number.isFinite(value) || value < 0 || value > 100) {
        return { message: `Enter ${areaLabels[i]} as a number from 0 to 100.` };
      }
      areas.push(value);
    }
    outcome = { areas };
  }

  const result = await declareResult(bookingId, outcome);
  if (!result.ok) {
    return {
      message: result.error === "NOT_FOUND" ? "Booking not found." : "A result is already saved.",
    };
  }
  updateTag(ADMIN_DASHBOARD_CACHE_TAG);
  revalidatePath("/admin/rounds");
  revalidatePath("/admin/learners");
  const mark = passMarkLabel(result.target, cms.levels);
  const months = cms.rules.passportValidMonths;
  const apps = cms.rules.applicationsPerPassport;
  const outcomeText =
    "absent" in outcome
      ? "Marked absent."
      : result.level === null
        ? `Saved: ${result.score}%. Failed. A Level ${result.target} round needs ${mark}, so no passport.`
        : result.passport === "upgraded"
          ? `Saved: ${result.score}%. Passed Level ${result.level}. Passport upgraded in place, valid ${months} months from today with ${apps} new applications.`
          : result.passport === "kept"
            ? `Saved: ${result.score}%. Passed Level ${result.level}. The learner already holds a higher passport, so it stays.`
            : `Saved: ${result.score}%. Passed Level ${result.level}. Passport issued for ${months} months with ${apps} applications.`;
  return { ok: true, message: outcomeText };
}
