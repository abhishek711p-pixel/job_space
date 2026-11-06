"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import {
  clearCompanyLogo,
  createJob,
  JOBS_CACHE_TAG,
  setCompanyLogo,
  updateJob,
} from "@/lib/services/jobs";
import { checkLogo } from "@/lib/admin/logo";
import { createJobSchema, updateJobSchema } from "@/lib/validators/job";
import { formDataToJobInput, formDataToValues } from "@/lib/admin/job-form";
import { assertAdminPortalEnabled } from "@/lib/admin/guard";

export type JobFormState = {
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
  submittedAt?: number;
};

function failed(formData: FormData, message: string, fieldErrors?: JobFormState["fieldErrors"]) {
  return { message, fieldErrors, values: formDataToValues(formData), submittedAt: Date.now() };
}

type LogoChange =
  | { kind: "none" }
  | { kind: "remove" }
  | { kind: "upload"; bytes: Uint8Array; mime: string }
  | { kind: "error"; message: string };

/** Reads the logo field. Checked before the job is saved, so a bad file saves nothing. */
async function readLogo(formData: FormData): Promise<LogoChange> {
  const file = formData.get("logo");
  if (file instanceof File && file.size > 0) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = checkLogo(bytes);
    return check.ok
      ? { kind: "upload", bytes, mime: check.mime }
      : { kind: "error", message: check.error };
  }
  return formData.get("removeLogo") === "on" ? { kind: "remove" } : { kind: "none" };
}

async function applyLogo(companyId: string, change: LogoChange) {
  if (change.kind === "upload") await setCompanyLogo(companyId, change.bytes, change.mime);
  else if (change.kind === "remove") await clearCompanyLogo(companyId);
}

function refreshCaches() {
  updateTag(JOBS_CACHE_TAG);
  revalidatePath("/admin", "layout");
}

export async function createJobAction(
  _prev: JobFormState,
  formData: FormData,
): Promise<JobFormState> {
  assertAdminPortalEnabled();

  const parsed = createJobSchema.safeParse(formDataToJobInput(formData));
  if (!parsed.success) {
    return failed(
      formData,
      "Fix the highlighted fields.",
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  const logo = await readLogo(formData);
  if (logo.kind === "error") {
    return failed(formData, "Fix the highlighted fields.", { logo: [logo.message] });
  }

  try {
    const job = await createJob(parsed.data);
    await applyLogo(job.company.id, logo);
  } catch (err) {
    if (err instanceof Error && err.message === "CATEGORY_NOT_FOUND") {
      return failed(formData, "That category doesn't exist.");
    }
    throw err;
  }

  refreshCaches();
  redirect("/admin/jobs?saved=created");
}

export async function updateJobAction(
  id: string,
  _prev: JobFormState,
  formData: FormData,
): Promise<JobFormState> {
  assertAdminPortalEnabled();

  const parsed = updateJobSchema.safeParse(formDataToJobInput(formData));
  if (!parsed.success) {
    return failed(
      formData,
      "Fix the highlighted fields.",
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  const logo = await readLogo(formData);
  if (logo.kind === "error") {
    return failed(formData, "Fix the highlighted fields.", { logo: [logo.message] });
  }

  let job;
  try {
    job = await updateJob(id, parsed.data);
  } catch (err) {
    if (err instanceof Error && err.message === "CATEGORY_NOT_FOUND") {
      return failed(formData, "That category doesn't exist.");
    }
    throw err;
  }
  if (!job) return failed(formData, "This job no longer exists.");
  await applyLogo(job.company.id, logo);

  refreshCaches();
  redirect("/admin/jobs?saved=updated");
}

const statusArgs = z.object({
  id: z.string().min(1),
  status: z.enum(["PUBLISHED", "CLOSED"]),
});

export async function setJobStatusAction(id: string, status: string): Promise<void> {
  assertAdminPortalEnabled();

  const args = statusArgs.parse({ id, status });
  await updateJob(args.id, { status: args.status });
  refreshCaches();
}
