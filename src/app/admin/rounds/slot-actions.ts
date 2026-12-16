"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/admin/auth";
import { validScheduleDay } from "@/lib/qualify/schedule";
import { istDayKey } from "@/lib/qualify/rules";
import { saveSchedule } from "@/lib/services/qualification-schedule";

export async function saveSlotSchedule(formData: FormData): Promise<void> {
  await assertAdmin();
  const scope = String(formData.get("scope") ?? "");
  const date = String(formData.get("date") ?? "");
  const kind = formData.get("kind");
  const day = kind === "daily" ? "" : date;
  const raw = String(formData.get("times") ?? "").trim();
  const times = [...new Set(raw.split(/[\s,]+/).filter(Boolean))].sort();
  const back = new URLSearchParams({ scope, date });
  if (
    !scope ||
    scope.length > 64 ||
    !validScheduleDay(date) ||
    (kind !== "daily" && kind !== "dated") ||
    (day && day < istDayKey(new Date())) ||
    raw.length > 200 ||
    times.length > 24 ||
    times.some((time) => !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))
  ) {
    back.set("notice", "invalid");
  } else if (await saveSchedule(scope, day, times)) {
    revalidatePath("/qualify/book");
    revalidatePath("/admin/rounds/slots");
    back.set("notice", "saved");
  } else {
    back.set("notice", "invalid");
  }
  redirect(`/admin/rounds/slots?${back}`);
}
