"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/admin/auth";
import { declareResult } from "@/lib/services/qualify";
import { AREA_LABELS } from "@/lib/qualify/rules";
import { passMarkLabel } from "@/lib/constants";

export type ResultFormState = { ok?: boolean; message?: string };

export async function declareResultAction(
  _prev: ResultFormState,
  formData: FormData,
): Promise<ResultFormState> {
  await assertAdmin();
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
  revalidatePath("/admin/learners");
  const mark = passMarkLabel(result.target);
  const outcomeText =
    "absent" in outcome
      ? "Marked absent."
      : result.level === null
        ? `Saved: ${result.score}%. Failed. A Level ${result.target} round needs ${mark}, so no passport.`
        : result.passport === "upgraded"
          ? `Saved: ${result.score}%. Passed Level ${result.level}. Passport upgraded in place, valid 3 months from today with 3 new applications.`
          : result.passport === "kept"
            ? `Saved: ${result.score}%. Passed Level ${result.level}. The learner already holds a higher passport, so it stays.`
            : `Saved: ${result.score}%. Passed Level ${result.level}. Passport issued for 3 months with 3 applications.`;
  return { ok: true, message: outcomeText };
}
