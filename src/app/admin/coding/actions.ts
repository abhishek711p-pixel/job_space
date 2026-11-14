"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/admin/auth";
import { runCodingSync, type SyncRun } from "@/lib/services/coding";

/** "Sync now" on the admin dashboard: sends what's queued without waiting for the scheduler. */
export async function runCodingSyncAction(): Promise<SyncRun> {
  await assertAdmin();
  const run = await runCodingSync({ maxMs: 55_000 });
  revalidatePath("/admin");
  return run;
}
