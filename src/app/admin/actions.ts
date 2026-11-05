"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { createJob, JOBS_CACHE_TAG, updateJob } from "@/lib/services/jobs";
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

  try {
    await createJob(parsed.data);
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
