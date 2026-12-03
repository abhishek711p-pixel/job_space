"use client";

import { clearApplied } from "@/lib/jobs/applied-jobs";
import { clearJobViewers } from "@/lib/jobs/use-job-viewer";
import { clearSaved } from "@/lib/saved-jobs";

/** Forgets everything this browser holds about the account, the moment sign-out starts. */
export function clearAccountState(): void {
  clearSaved();
  clearApplied();
  clearJobViewers();
}
