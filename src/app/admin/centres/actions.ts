"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/admin/auth";
import { checkCentre, parseCentreCsv } from "@/lib/qualify/centres";
import { createCentre, importCentres, setCentreActive, updateCentre } from "@/lib/services/centres";

export type CentreFormState = {
  message?: string;
  errors?: Record<string, string | undefined>;
  values?: Record<string, string>;
  submittedAt?: number;
};

function read(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  return {
    name: get("name"),
    brand: get("brand"),
    address: get("address"),
    city: get("city"),
    state: get("state"),
    pincode: get("pincode"),
    mapsLink: get("mapsLink"),
    latitude: get("latitude"),
    longitude: get("longitude"),
  };
}

/** Adds a centre (id null) or saves changes to one. */
export async function saveCentreAction(
  id: string | null,
  _prev: CentreFormState,
  formData: FormData,
): Promise<CentreFormState> {
  await assertAdmin();
  const values = read(formData);
  const check = checkCentre(values);
  if (!check.ok) {
    return {
      message: "Fix the highlighted fields.",
      errors: check.errors,
      values,
      submittedAt: Date.now(),
    };
  }
  if (id) {
    if (!(await updateCentre(id, check.centre))) {
      return { message: "This centre no longer exists.", values, submittedAt: Date.now() };
    }
  } else {
    await createCentre(check.centre);
  }
  revalidatePath("/admin/centres");
  redirect(`/admin/centres?saved=${id ? "updated" : "added"}`);
}

/** Off hides it from new jobs and bookings; bookings already made keep it. */
export async function setCentreActiveAction(id: string, active: boolean): Promise<void> {
  await assertAdmin();
  await setCentreActive(String(id), Boolean(active));
  revalidatePath("/admin/centres");
}

export type ImportState = {
  added?: number;
  skipped?: number;
  errors?: { line: number; message: string }[];
  message?: string;
};

const MAX_CSV_BYTES = 2 * 1024 * 1024;

/** Adds centres from a CSV file or pasted CSV text. Rows with mistakes are listed, not saved. */
export async function importCentresAction(
  _prev: ImportState,
  formData: FormData,
): Promise<ImportState> {
  await assertAdmin();
  const file = formData.get("file");
  let text = "";
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_CSV_BYTES) return { message: "Keep the file under 2 MB." };
    text = await file.text();
  } else {
    const pasted = formData.get("csv");
    text = typeof pasted === "string" ? pasted : "";
  }
  if (!text.trim()) return { message: "Choose a CSV file or paste the rows." };

  const { centres, errors } = parseCentreCsv(text);
  if (centres.length === 0) return { errors, message: "Nothing was added." };
  const { added, skipped } = await importCentres(centres);
  revalidatePath("/admin/centres");
  return { added, skipped, errors };
}
