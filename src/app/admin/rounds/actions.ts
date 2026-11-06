"use server";

import { revalidatePath } from "next/cache";
import { assertAdminPortalEnabled } from "@/lib/admin/guard";
import { declareResult } from "@/lib/services/qualify";
import { AREA_LABELS } from "@/lib/qualify/rules";

export type ResultFormState = { ok?: boolean; message?: string };

/** Saves the four area scores (or marks the learner absent) for one booking. */
export async function declareResultAction(
  _prev: ResultFormState,
  formData: FormData,
): Promise<ResultFormState> {
  assertAdminPortalEnabled();
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!bookingId) return { message: "Missing booking." };

  let outcome: { absent: true } | { areas: number[] };
  if (formData.get("absent") === "1") {
    outcome = { absent: true };
  } else {
    const areas: number[] = [];
    for (let i = 0; i < AREA_LABELS.length; i++) {
      const raw = String(formData.get(`area${i}`) ?? "").trim();
      const value = Number(raw);
      if (raw === "" || !Number.isFinite(value) || value < 0 || value > 100) {
        return { message: `Enter ${AREA_LABELS[i]} as a number from 0 to 100.` };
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
  revalidatePath("/admin/rounds");
  return {
    ok: true,
    message:
      "absent" in outcome
        ? "Marked absent."
        : result.level
          ? `Saved: ${result.score}%, Level ${result.level}. Passport issued for 3 months.`
          : `Saved: ${result.score}%. Didn't qualify, so no passport.`,
  };
}
