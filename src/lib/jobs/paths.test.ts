import { expect, it } from "vitest";
import { jobPath, jobBookingPath, withQuery } from "./paths";
import { applyJobOf, finishProfileHref } from "@/lib/auth/next-path";

it("uses the job name for job and booking URLs", () => {
  const job = { id: "c123456789012345678901234", slug: "data-analyst-2" };
  expect(jobPath(job)).toBe("/jobs/data-analyst-2");
  expect(jobBookingPath(job)).toBe("/jobs/data-analyst-2/book");
  expect(jobBookingPath()).toBe("/qualify/book");
  expect(applyJobOf(jobBookingPath(job))).toBe(job.slug);
  expect(finishProfileHref(jobBookingPath(job))).toBe("/jobs/data-analyst-2/apply");
});

it("keeps legacy identifiers and preserves query parameters on redirects", () => {
  expect(jobPath({ id: "old-id" })).toBe("/jobs/old-id");
  expect(withQuery("/jobs/data-analyst/apply", { step: "apply", tag: ["a", "b"] })).toBe(
    "/jobs/data-analyst/apply?step=apply&tag=a&tag=b",
  );
});
