"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/admin/auth";
import { ADMIN_DASHBOARD_CACHE_TAG } from "@/lib/services/admin-jobs";
import { setApplicationStatus } from "@/lib/services/applications";
import { APPLICATION_STATUSES } from "@/lib/applications/status";

export type StatusFormState = { message?: string; ok?: boolean; savedAt?: number };

const schema = z.object({
  id: z.string().min(1).max(64),
  status: z.enum(APPLICATION_STATUSES),
  note: z
    .string()
    .trim()
    .max(500)
    .transform((v) => v || null),
});

export async function setApplicationStatusAction(
  _prev: StatusFormState,
  formData: FormData,
): Promise<StatusFormState> {
  await assertAdmin();
  const parsed = schema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return { message: "Pick a status. Notes can be up to 500 characters." };

  const saved = await setApplicationStatus(parsed.data.id, parsed.data.status, parsed.data.note);
  if (!saved) return { message: "That application no longer exists." };
  updateTag(ADMIN_DASHBOARD_CACHE_TAG);
  revalidatePath("/admin/applications");
  // The learner sees the new step in Applied and on the job's page.
  revalidatePath("/applications");
  return { ok: true, message: "Saved", savedAt: Date.now() };
}
