"use client";

import { useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Eye,
  History,
  Home,
  IdCard,
  Layers,
  RotateCcw,
  Save,
  Scale,
  Search,
  Settings,
  UploadCloud,
  X,
} from "lucide-react";
import {
  discardCmsDraftAction,
  publishCmsAction,
  restoreCmsRevisionAction,
  saveCmsDraftAction,
  type CmsActionResult,
} from "@/app/admin/cms/actions";
import ContentSectionsEditor from "@/components/admin/cms/ContentSectionsEditor";
import CmsPreviewModal from "@/components/admin/cms/CmsPreviewModal";
import LevelsEditor from "@/components/admin/cms/LevelsEditor";
import RulesEditor from "@/components/admin/cms/RulesEditor";
import VersionHistoryPanel from "@/components/admin/cms/VersionHistoryPanel";
import { CMS_CATEGORIES, type CmsCategoryId } from "@/lib/cms/registry";
import { validateCmsConfig } from "@/lib/cms/schema";
import type { CmsConfig, CmsWorkspaceView } from "@/lib/cms/types";

const CATEGORY_ICONS: Record<CmsCategoryId, typeof Layers> = {
  levels: Layers,
  rules: Settings,
  hero: Home,
  jobs: BriefcaseBusiness,
  passport: IdCard,
  recruiters: Building2,
  footer: Scale,
  history: History,
};

function categoryHasDraftChanges(
  id: CmsCategoryId,
  draft: CmsConfig,
  published: CmsConfig,
): boolean {
  switch (id) {
    case "levels":
      return JSON.stringify(draft.levels) !== JSON.stringify(published.levels);
    case "rules":
      return JSON.stringify(draft.rules) !== JSON.stringify(published.rules);
    case "hero":
      return JSON.stringify(draft.content.hero) !== JSON.stringify(published.content.hero);
    case "jobs":
      return JSON.stringify(draft.content.jobs) !== JSON.stringify(published.content.jobs);
    case "passport":
      return JSON.stringify(draft.content.passport) !== JSON.stringify(published.content.passport);
    case "recruiters":
      return (
        JSON.stringify(draft.content.recruiters) !== JSON.stringify(published.content.recruiters)
      );
    case "footer":
      return (
        JSON.stringify(draft.content.footer) !== JSON.stringify(published.content.footer) ||
        JSON.stringify(draft.content.legal) !== JSON.stringify(published.content.legal)
      );
    case "history":
      return false;
  }
}

export default function CmsWorkspace({ initial }: { initial: CmsWorkspaceView }) {
  const [workspace, setWorkspace] = useState<CmsWorkspaceView>(initial);
  const [draft, setDraft] = useState<CmsConfig>(initial.draft);
  const [activeCategory, setActiveCategory] = useState<CmsCategoryId>("levels");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [summaryInput, setSummaryInput] = useState("");
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    message: string;
    issues?: { path: string; message: string }[];
  } | null>(null);
  const [pending, startTransition] = useTransition();

  const clientValidation = useMemo(() => validateCmsConfig(draft), [draft]);
  const clientIssues = clientValidation.ok ? [] : clientValidation.issues;

  const hasLocalUnsavedEdits = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(workspace.draft),
    [draft, workspace.draft],
  );
  const hasPendingDiffFromPublished = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(workspace.published),
    [draft, workspace.published],
  );

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CMS_CATEGORIES;
    return CMS_CATEGORIES.filter(
      (cat) =>
        cat.label.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.whereUsed.some((w) => w.toLowerCase().includes(q)) ||
        cat.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [searchQuery]);

  const effectiveCategory: CmsCategoryId = visibleCategories.some((c) => c.id === activeCategory)
    ? activeCategory
    : (visibleCategories[0]?.id ?? "levels");

  const activeMeta = CMS_CATEGORIES.find((c) => c.id === effectiveCategory) ?? CMS_CATEGORIES[0]!;

  function applyResult(res: CmsActionResult) {
    if (!res.ok) {
      setFeedback({ kind: "error", message: res.message, issues: res.issues });
      return;
    }
    if (res.workspace) {
      setWorkspace(res.workspace);
      setDraft(res.workspace.draft);
    }
    setFeedback({ kind: "success", message: res.message });
  }

  function handleSaveDraft() {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveCmsDraftAction(draft);
      applyResult(res);
    });
  }

  function handleConfirmPublish() {
    setFeedback(null);
    startTransition(async () => {
      const summary = summaryInput.trim() || "Updated CMS configuration";
      const res = await publishCmsAction(draft, summary);
      if (res.ok) {
        setPublishOpen(false);
        setSummaryInput("");
      }
      applyResult(res);
    });
  }

  function handleConfirmDiscard() {
    setFeedback(null);
    startTransition(async () => {
      const res = await discardCmsDraftAction();
      if (res.ok) setDiscardOpen(false);
      applyResult(res);
    });
  }

  function handleRestoreRevision(revisionId: string, mode: "draft" | "publish") {
    setFeedback(null);
    startTransition(async () => {
      const res = await restoreCmsRevisionAction(revisionId, mode);
      if (res.ok && mode === "draft") {
        setActiveCategory("levels");
      }
      applyResult(res);
    });
  }

  const changedCategoryLabels = CMS_CATEGORIES.filter((cat) =>
    categoryHasDraftChanges(cat.id, draft, workspace.published),
  ).map((cat) => cat.label);

  return (
    <div className="space-y-5">
      <header className="border-line bg-surface rounded-2xl border p-4 md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-fg text-2xl font-bold tracking-tight md:text-3xl">
                Content Management
              </h1>
              <span className="border-line bg-canvas text-fg rounded-full border px-2.5 py-0.5 text-xs font-semibold">
                {workspace.publishedVersion
                  ? `Published v${workspace.publishedVersion}`
                  : "Default baseline"}
              </span>
              {hasPendingDiffFromPublished && (
                <span className="bg-accent-soft text-accent rounded-full px-2.5 py-0.5 text-xs font-semibold">
                  {hasLocalUnsavedEdits ? "Unsaved edits" : "Unpublished draft"}
                </span>
              )}
            </div>
            <p className="text-subtle mt-1 text-[15px] leading-relaxed">
              Manage qualification thresholds, business rules, and website copy dynamically. Save to
              Draft to test in Preview, then Publish to update every page cleanly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => setPreviewOpen(true)}
              className="border-line text-fg hover:bg-canvas inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors"
            >
              <Eye size={16} aria-hidden />
              Preview
            </button>

            <button
              type="button"
              disabled={
                pending || (!hasPendingDiffFromPublished && !workspace.hasUnpublishedChanges)
              }
              onClick={() => setDiscardOpen(true)}
              className="border-line text-fg hover:bg-canvas inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw size={15} aria-hidden />
              Discard draft
            </button>

            <button
              type="button"
              disabled={pending || !clientValidation.ok}
              onClick={handleSaveDraft}
              className="border-fg bg-canvas text-fg hover:bg-surface inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Save size={15} aria-hidden />
              {pending ? "Saving..." : "Save draft"}
            </button>

            <button
              type="button"
              disabled={pending || !clientValidation.ok}
              onClick={() => setPublishOpen(true)}
              className="bg-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <UploadCloud size={16} aria-hidden />
              Publish live
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full max-w-md">
            <span className="sr-only">Search CMS sections or settings</span>
            <Search
              size={16}
              className="text-subtle pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
              aria-hidden
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search levels, thresholds, FAQs, privacy, copy..."
              className="ui-input h-10 pr-9 pl-10 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear CMS search"
                onClick={() => setSearchQuery("")}
                className="text-subtle hover:text-fg absolute top-1/2 right-2.5 -translate-y-1/2"
              >
                <X size={15} />
              </button>
            )}
          </label>

          {workspace.draftUpdatedAt && (
            <p className="text-subtle text-xs">
              Last draft saved by{" "}
              <span className="text-fg font-medium">{workspace.draftUpdatedBy ?? "Admin"}</span>
            </p>
          )}
        </div>
      </header>

      {feedback && (
        <div
          role={feedback.kind === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-sm ${
            feedback.kind === "error"
              ? "border-danger/35 bg-danger-soft text-danger"
              : "border-success/35 bg-success-soft text-fg"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.kind === "error" ? (
              <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
            ) : (
              <CheckCircle2 size={18} className="text-success mt-0.5 shrink-0" aria-hidden />
            )}
            <div>
              <p className="font-semibold">{feedback.message}</p>
              {feedback.issues && feedback.issues.length > 0 && (
                <ul className="mt-1 list-disc pl-4 text-xs">
                  {feedback.issues.slice(0, 6).map((iss, idx) => (
                    <li key={`${iss.path}-${idx}`}>
                      <span className="font-mono">{iss.path}</span>: {iss.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="text-subtle hover:text-fg shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {!clientValidation.ok && (
        <div
          role="alert"
          className="border-danger/35 bg-danger-soft text-danger rounded-2xl border p-4 text-sm"
        >
          <p className="font-semibold">
            {clientIssues.length} validation {clientIssues.length === 1 ? "issue" : "issues"} in
            your draft:
          </p>
          <ul className="mt-1 list-disc pl-4 text-xs">
            {clientIssues.slice(0, 5).map((iss, idx) => (
              <li key={`${iss.path}-${idx}`}>{iss.message}</li>
            ))}
          </ul>
        </div>
      )}

      {publishOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-confirm-title"
          className="border-accent/40 bg-surface rounded-2xl border p-5 shadow-lg"
        >
          <h2 id="publish-confirm-title" className="text-fg text-lg font-bold">
            Publish CMS changes live?
          </h2>
          <p className="text-subtle mt-1 text-sm">
            {changedCategoryLabels.length > 0
              ? `Sections changing live: ${changedCategoryLabels.join(", ")}. `
              : "No changes detected from the currently published configuration. "}
            If pay thresholds changed, active jobs will automatically recalculate their required
            level.
          </p>

          <label htmlFor="cms-publish-summary" className="text-fg mt-4 block text-sm font-semibold">
            Version change note (for audit history)
          </label>
          <input
            id="cms-publish-summary"
            type="text"
            value={summaryInput}
            onChange={(e) => setSummaryInput(e.target.value)}
            placeholder="e.g. Updated Level 1/2 pass marks and added announcement banner"
            className="ui-input mt-1.5 h-10 text-sm"
          />

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => setPublishOpen(false)}
              className="border-line text-fg hover:bg-canvas rounded-xl border px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={handleConfirmPublish}
              className="bg-accent rounded-xl px-5 py-2 text-sm font-semibold text-white hover:brightness-95"
            >
              {pending ? "Publishing..." : "Confirm & Publish Live"}
            </button>
          </div>
        </div>
      )}

      {discardOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="discard-confirm-title"
          className="border-danger/35 bg-surface rounded-2xl border p-5 shadow-lg"
        >
          <h2 id="discard-confirm-title" className="text-fg text-lg font-bold">
            Discard all draft changes?
          </h2>
          <p className="text-subtle mt-1 text-sm">
            This resets your Draft back to the currently published live version. Published version
            history is not affected.
          </p>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => setDiscardOpen(false)}
              className="border-line text-fg hover:bg-canvas rounded-xl border px-4 py-2 text-sm font-semibold"
            >
              Keep editing
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={handleConfirmDiscard}
              className="bg-danger rounded-xl px-5 py-2 text-sm font-semibold text-white"
            >
              {pending ? "Resetting..." : "Discard draft"}
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[236px_minmax(0,1fr)] xl:items-start">
        <nav
          aria-label="Content Management sections"
          className="border-line bg-surface flex gap-1.5 overflow-x-auto rounded-2xl border p-2 xl:sticky xl:top-20 xl:flex-col"
        >
          {visibleCategories.length === 0 ? (
            <p className="text-subtle px-3 py-2 text-xs">No matching categories.</p>
          ) : (
            visibleCategories.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id];
              const active = cat.id === effectiveCategory;
              const modified = categoryHasDraftChanges(cat.id, draft, workspace.published);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors xl:w-full ${
                    active ? "bg-fg text-canvas" : "text-fg hover:bg-canvas"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon size={16} aria-hidden className="shrink-0" />
                    <span className="whitespace-nowrap">{cat.label}</span>
                  </span>
                  {modified && (
                    <span
                      title="Has unpublished changes"
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        active ? "bg-accent" : "bg-accent"
                      }`}
                    />
                  )}
                </button>
              );
            })
          )}
        </nav>

        <div className="min-w-0 space-y-5">
          <div className="border-line bg-surface rounded-2xl border px-4 py-3.5 md:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-fg text-sm font-bold">{activeMeta.label}</p>
              <p className="text-subtle text-xs">Where used: {activeMeta.whereUsed.join(" · ")}</p>
            </div>
            <p className="text-subtle mt-1 text-xs leading-relaxed">{activeMeta.description}</p>
          </div>

          {effectiveCategory === "levels" && (
            <LevelsEditor
              levels={draft.levels}
              publishedLevels={workspace.published.levels}
              issues={clientIssues}
              onChange={(levels) => setDraft({ ...draft, levels })}
            />
          )}

          {effectiveCategory === "rules" && (
            <RulesEditor
              rules={draft.rules}
              publishedRules={workspace.published.rules}
              issues={clientIssues}
              onChange={(rules) => setDraft({ ...draft, rules })}
            />
          )}

          {(effectiveCategory === "hero" ||
            effectiveCategory === "jobs" ||
            effectiveCategory === "passport" ||
            effectiveCategory === "recruiters" ||
            effectiveCategory === "footer") && (
            <ContentSectionsEditor
              category={effectiveCategory}
              draft={draft}
              published={workspace.published}
              searchQuery={searchQuery}
              issues={clientIssues}
              onChange={setDraft}
            />
          )}

          {effectiveCategory === "history" && (
            <VersionHistoryPanel
              revisions={workspace.revisions}
              publishedVersion={workspace.publishedVersion}
              busy={pending}
              onRestore={handleRestoreRevision}
            />
          )}
        </div>
      </div>

      <CmsPreviewModal
        open={previewOpen}
        draft={draft}
        hasUnpublishedChanges={hasPendingDiffFromPublished}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
}
