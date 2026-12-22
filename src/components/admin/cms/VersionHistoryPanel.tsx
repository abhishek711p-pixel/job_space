"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, History, RotateCcw, Trash2, UploadCloud } from "lucide-react";
import type { CmsConfig, CmsRevisionView } from "@/lib/cms/types";

function formatRevisionTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function summarizeChanges(curr: CmsConfig, prev?: CmsConfig): string[] {
  if (!prev) return ["Initial published configuration"];
  const notes: string[] = [];
  if (JSON.stringify(curr.levels) !== JSON.stringify(prev.levels)) {
    notes.push(`Levels (${curr.levels.length} tiers / thresholds updated)`);
  }
  if (JSON.stringify(curr.rules) !== JSON.stringify(prev.rules)) {
    notes.push("Qualification rules & limits updated");
  }
  if (JSON.stringify(curr.content.hero) !== JSON.stringify(prev.content.hero)) {
    notes.push("Home hero & announcement copy updated");
  }
  if (JSON.stringify(curr.content.jobs) !== JSON.stringify(prev.content.jobs)) {
    notes.push("Jobs, Saved & Applications status copy updated");
  }
  if (JSON.stringify(curr.content.passport) !== JSON.stringify(prev.content.passport)) {
    notes.push("Passport & booking copy updated");
  }
  if (JSON.stringify(curr.content.recruiters) !== JSON.stringify(prev.content.recruiters)) {
    notes.push("Showcase, Recruiters & FAQs updated");
  }
  if (JSON.stringify(curr.content.footer) !== JSON.stringify(prev.content.footer)) {
    notes.push("Footer & support email updated");
  }
  if (JSON.stringify(curr.content.legal) !== JSON.stringify(prev.content.legal)) {
    notes.push("Privacy Policy / Terms updated");
  }
  return notes.length > 0 ? notes : ["No structural changes from prior version"];
}

export default function VersionHistoryPanel({
  revisions,
  publishedVersion,
  busy,
  onRestore,
  onDelete,
}: {
  revisions: CmsRevisionView[];
  publishedVersion: number | null;
  busy: boolean;
  onRestore: (revisionId: string, mode: "draft" | "publish") => void;
  onDelete: (revisionId: string) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmPublishId, setConfirmPublishId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (revisions.length === 0) {
    return (
      <section className="border-line bg-surface rounded-lg border p-8 text-center">
        <History size={24} className="text-subtle mx-auto" aria-hidden />
        <h2 className="text-fg mt-3 text-lg font-bold">No published revisions yet</h2>
        <p className="text-subtle mt-1 text-sm">
          The website is currently serving the built-in defaults. Publish your first revision to
          start an audit trail with one-click rollback.
        </p>
      </section>
    );
  }

  return (
    <section className="border-line bg-surface rounded-lg border p-4 md:p-6">
      <div className="border-line border-b pb-4">
        <h2 className="text-fg text-lg font-bold tracking-tight">Published Revision History</h2>
        <p className="text-subtle mt-1 text-sm">
          Every publish creates a saved snapshot. Load, restore, or delete earlier versions; the live version is protected.
        </p>
      </div>

      <ul className="divide-line mt-4 divide-y">
        {revisions.map((rev, idx) => {
          const isCurrent = rev.version === publishedVersion;
          const prev = revisions[idx + 1];
          const changes = !prev && rev.version > 1 ? ["No earlier retained version"] : summarizeChanges(rev.data, prev?.data);
          const expanded = expandedId === rev.id;
          const confirming = confirmPublishId === rev.id;
          const confirmingDelete = confirmDeleteId === rev.id;

          return (
            <li key={rev.id} className="py-4 first:pt-2 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-ink rounded-md px-2 py-0.5 font-mono text-xs font-bold text-white">
                      v{rev.version}
                    </span>
                    {isCurrent && (
                      <span className="bg-success-soft text-success rounded-full px-2.5 py-0.5 text-xs font-semibold">
                        Live now
                      </span>
                    )}
                    {rev.restoredFromId && (
                      <span className="bg-accent-soft text-accent rounded-full px-2.5 py-0.5 text-xs font-semibold">
                        Restored snapshot
                      </span>
                    )}
                    <p className="text-fg text-sm font-semibold">{rev.summary}</p>
                  </div>
                  <p className="text-subtle mt-1 text-xs">
                    Published by <span className="text-fg font-medium">{rev.publishedBy}</span> on{" "}
                    {formatRevisionTime(rev.createdAt)} IST
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {changes.map((note) => (
                      <span
                        key={note}
                        className="border-line bg-canvas text-subtle rounded-full border px-2.5 py-0.5 text-[11px]"
                      >
                        {note}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRestore(rev.id, "draft")}
                    className="border-line text-fg hover:bg-canvas inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                  >
                    <RotateCcw size={13} aria-hidden />
                    Load to draft
                  </button>
                  {!isCurrent && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { setConfirmDeleteId(null); setConfirmPublishId(confirming ? null : rev.id); }}
                      className="bg-fg text-canvas inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                    >
                      <UploadCloud size={13} aria-hidden />
                      Restore & publish
                    </button>
                  )}
                  {!isCurrent && (
                    <button type="button" disabled={busy} aria-label={`Delete version v${rev.version}`} onClick={() => { setConfirmPublishId(null); setConfirmDeleteId(confirmingDelete ? null : rev.id); }} className="border-line text-danger hover:bg-danger-soft inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
                      <Trash2 size={13} aria-hidden /> Delete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : rev.id)}
                    aria-expanded={expanded}
                    className="border-line text-subtle hover:text-fg inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium"
                  >
                    Snapshot
                    {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                </div>
              </div>

              {confirming && (
                <div className="border-accent/40 bg-accent-soft/60 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm">
                  <p className="text-fg text-xs font-medium">
                    Publish v{rev.version} immediately across all user & admin pages? This creates a
                    new sequential revision.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmPublishId(null)}
                      className="border-line bg-surface text-fg rounded-lg border px-3 py-1.5 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setConfirmPublishId(null);
                        onRestore(rev.id, "publish");
                      }}
                      className="bg-accent rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm live rollback
                    </button>
                  </div>
                </div>
              )}

              {confirmingDelete && (
                <div className="border-danger/35 bg-danger-soft mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm">
                  <p className="text-fg text-xs font-medium">Permanently delete version v{rev.version}? It will no longer be available to restore.</p>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setConfirmDeleteId(null)} className="border-line bg-surface text-fg rounded-lg border px-3 py-1.5 text-xs font-semibold">Cancel</button>
                    <button type="button" disabled={busy} onClick={() => { setConfirmDeleteId(null); onDelete(rev.id); }} className="bg-danger rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Delete version</button>
                  </div>
                </div>
              )}

              {expanded && (
                <div className="border-line bg-canvas mt-3 rounded-xl border p-3.5 text-xs">
                  <p className="text-fg font-semibold">Levels snapshot</p>
                  <ul className="text-subtle mt-1 space-y-1">
                    {rev.data.levels.map((l) => (
                      <li key={l.level}>
                        Level {l.level} ({l.name}): Pass {l.minScore}% ({l.passMarkMode}), Max pay{" "}
                        {l.salaryMaxInr
                          ? `₹${(l.salaryMaxInr / 100_000).toFixed(1)} LPA`
                          : "Unlimited"}
                        , {l.online ? "Online/Centre" : "Centre only"}
                      </li>
                    ))}
                  </ul>
                  <p className="text-fg mt-3 font-semibold">Rules snapshot</p>
                  <p className="text-subtle mt-0.5">
                    Reattempt: {rev.data.rules.reattemptDays}d Validity:{" "}
                    {rev.data.rules.passportValidMonths}m Apps/passport:{" "}
                    {rev.data.rules.applicationsPerPassport} Online:{" "}
                    {rev.data.rules.onlineRound.minutes}m / {rev.data.rules.onlineRound.questions}Q
                     Centre: {rev.data.rules.centreRound.minutes}m /{" "}
                    {rev.data.rules.centreRound.questions}Q
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
