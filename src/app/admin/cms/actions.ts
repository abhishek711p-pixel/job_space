"use server";

import { requireAdmin } from "@/lib/admin/auth";
import {
  deleteCmsRevision,
  discardCmsDraft,
  getAdminCmsWorkspace,
  publishCmsConfig,
  restoreCmsRevision,
  saveCmsDraft,
} from "@/lib/services/cms";
import type { CmsWorkspaceView } from "@/lib/cms/types";

/** "Updated 12 active passports." when the applications-per-passport number changed. */
function passportNote(count: number): string {
  return count > 0
    ? ` Updated applications on ${count} active ${count === 1 ? "passport" : "passports"}.`
    : "";
}

export type CmsActionResult = {
  ok: boolean;
  message: string;
  issues?: { path: string; message: string }[];
  workspace?: CmsWorkspaceView;
};

export async function saveCmsDraftAction(rawConfig: unknown): Promise<CmsActionResult> {
  const admin = await requireAdmin("/admin/cms");
  const res = await saveCmsDraft(rawConfig, admin.email);
  if (!res.ok) {
    return { ok: false, message: res.message, issues: res.issues };
  }
  const workspace = await getAdminCmsWorkspace();
  return {
    ok: true,
    message: "Draft saved. Live users still see the published version until you publish.",
    workspace,
  };
}

export async function publishCmsAction(
  rawConfig: unknown,
  summary: string,
): Promise<CmsActionResult> {
  const admin = await requireAdmin("/admin/cms");
  const res = await publishCmsConfig(rawConfig, summary, admin.email);
  if (!res.ok) {
    return { ok: false, message: res.message, issues: res.issues };
  }
  const workspace = await getAdminCmsWorkspace();
  const jobNote =
    res.jobsRecalculated > 0
      ? ` Recalculated levels for ${res.jobsRecalculated} ${res.jobsRecalculated === 1 ? "job" : "jobs"}.`
      : "";
  return {
    ok: true,
    message: `Published version v${res.version} live across the website.${jobNote}${passportNote(res.passportsUpdated)}`,
    workspace,
  };
}

export async function discardCmsDraftAction(): Promise<CmsActionResult> {
  const admin = await requireAdmin("/admin/cms");
  await discardCmsDraft(admin.email);
  const workspace = await getAdminCmsWorkspace();
  return {
    ok: true,
    message: "Draft discarded and reset to the currently published version.",
    workspace,
  };
}

export async function restoreCmsRevisionAction(
  revisionId: string,
  mode: "draft" | "publish",
): Promise<CmsActionResult> {
  const admin = await requireAdmin("/admin/cms");
  const res = await restoreCmsRevision(revisionId, mode, admin.email);
  if (!res.ok) {
    return { ok: false, message: res.message, issues: res.issues };
  }
  const workspace = await getAdminCmsWorkspace();
  if (res.mode === "draft") {
    return {
      ok: true,
      message: "Loaded that version into Draft. Preview it and publish whenever ready.",
      workspace,
    };
  }
  const jobNote =
    res.jobsRecalculated > 0
      ? ` Recalculated ${res.jobsRecalculated} ${res.jobsRecalculated === 1 ? "job" : "jobs"}.`
      : "";
  return {
    ok: true,
    message: `Restored v${res.restoredFromVersion} and published live as v${res.version}.${jobNote}${passportNote(res.passportsUpdated)}`,
    workspace,
  };
}

export async function deleteCmsRevisionAction(revisionId: string): Promise<CmsActionResult> {
  await requireAdmin("/admin/cms");
  if (typeof revisionId !== "string" || !revisionId.trim() || revisionId.length > 128) {
    return { ok: false, message: "Invalid version." };
  }
  const result = await deleteCmsRevision(revisionId);
  if (!result.ok) return result;
  return { ok: true, message: "Version deleted.", workspace: await getAdminCmsWorkspace() };
}
