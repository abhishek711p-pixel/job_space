"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/admin/auth";
import { runCodingSync, type SyncRun } from "@/lib/services/coding";

export async function runCodingSyncAction(): Promise<SyncRun> {
  await assertAdmin();
  const run = await runCodingSync({ maxMs: 55_000 });
  revalidatePath("/admin");
  return run;
}
