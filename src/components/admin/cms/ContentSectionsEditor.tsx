"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  CmsSectionCard,
  CmsStringListEditor,
  CmsTextField,
  CmsToggle,
} from "@/components/admin/cms/CmsFieldRow";
import { APPLICATION_STATUS_LABELS, APPLICATION_STATUSES } from "@/lib/applications/status";
import type { CmsCategoryId } from "@/lib/cms/registry";
import type {
  CmsConfig,
  CmsFaqItem,
  CmsIconStep,
  CmsLegalSection,
  CmsTitleDetail,
} from "@/lib/cms/types";

function matchesQuery(q: string, ...parts: string[]): boolean {
  const clean = q.trim().toLowerCase();
  if (!clean) return true;
  return parts.some((p) => p.toLowerCase().includes(clean));
}

function FaqEditorList({
  items,
  publishedItems,
  onChange,
}: {
  items: CmsFaqItem[];
  publishedItems: CmsFaqItem[];
  onChange: (next: CmsFaqItem[]) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-fg text-sm font-semibold">FAQ questions & answers ({items.length})</p>
        <button
          type="button"
          onClick={() => onChange([...items, { q: "", a: "" }])}
          className="border-line text-fg hover:bg-canvas inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
        >
          <Plus size={14} aria-hidden />
          Add question
        </button>
      </div>

      {items.map((faq, idx) => {
        const pub = publishedItems[idx];
        return (
          <div key={idx} className="border-line bg-canvas rounded-xl border p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-subtle text-xs font-semibold uppercase">FAQ #{idx + 1}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => {
                    const next = [...items];
                    const [moved] = next.splice(idx, 1);
                    if (moved) next.splice(idx - 1, 0, moved);
                    onChange(next);
                  }}
                  aria-label={`Move FAQ ${idx + 1} up`}
                  className="border-line text-subtle hover:text-fg grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-35"
                >
                  <ArrowUp size={14} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => {
                    const next = [...items];
                    const [moved] = next.splice(idx, 1);
                    if (moved) next.splice(idx + 1, 0, moved);
                    onChange(next);
                  }}
                  aria-label={`Move FAQ ${idx + 1} down`}
                  className="border-line text-subtle hover:text-fg grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-35"
                >
                  <ArrowDown size={14} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={items.length <= 1}
                  onClick={() => onChange(items.filter((_, i) => i !== idx))}
                  aria-label={`Remove FAQ ${idx + 1}`}
                  className="border-line text-subtle hover:text-danger grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-35"
                >
                  <Trash2 size={14} aria-hidden />
                </button>
              </div>
            </div>
            <div className="space-y-3">
              <CmsTextField
                id={`faq-q-${idx}`}
                label="Question"
                value={faq.q}
                publishedValue={pub?.q}
                onChange={(q) => {
                  const next = [...items];
                  next[idx] = { ...faq, q };
                  onChange(next);
                }}
              />
              <CmsTextField
                id={`faq-a-${idx}`}
                label="Answer"
                multiline
                rows={2}
                value={faq.a}
                publishedValue={pub?.a}
                onChange={(a) => {
                  const next = [...items];
                  next[idx] = { ...faq, a };
                  onChange(next);
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LegalSectionList({
  prefix,
  title,
  sections,
  publishedSections,
  onChange,
}: {
  prefix: string;
  title: string;
  sections: CmsLegalSection[];
  publishedSections: CmsLegalSection[];
  onChange: (next: CmsLegalSection[]) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-fg text-sm font-semibold">
          {title} sections ({sections.length})
        </p>
        <button
          type="button"
          onClick={() => onChange([...sections, { heading: "", body: "" }])}
          className="border-line text-fg hover:bg-canvas inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
        >
          <Plus size={14} aria-hidden />
          Add section
        </button>
      </div>

      {sections.map((sec, idx) => {
        const pub = publishedSections[idx];
        return (
          <div key={idx} className="border-line bg-canvas rounded-xl border p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-subtle text-xs font-semibold uppercase">Section {idx + 1}</span>
              <button
                type="button"
                disabled={sections.length <= 1}
                onClick={() => onChange(sections.filter((_, i) => i !== idx))}
                aria-label={`Remove section ${idx + 1}`}
                className="border-line text-subtle hover:text-danger grid h-8 w-8 place-items-center rounded-lg border disabled:opacity-35"
              >
                <Trash2 size={14} aria-hidden />
              </button>
            </div>
            <div className="space-y-3">
              <CmsTextField
                id={`${prefix}-h-${idx}`}
                label="Heading"
                value={sec.heading}
                publishedValue={pub?.heading}
                onChange={(heading) => {
                  const next = [...sections];
                  next[idx] = { ...sec, heading };
                  onChange(next);
                }}
              />
              <CmsTextField
                id={`${prefix}-b-${idx}`}
                label="Paragraph body (optional)"
                multiline
                rows={2}
                value={sec.body ?? ""}
                publishedValue={pub?.body ?? ""}
                onChange={(body) => {
                  const next = [...sections];
                  next[idx] = { ...sec, body: body || undefined };
                  onChange(next);
                }}
              />
              <CmsStringListEditor
                label="Bullet points (optional)"
                items={sec.points ?? []}
                publishedItems={pub?.points ?? []}
                minItems={0}
                addLabel="Add bullet point"
                placeholder="Legal clause or item"
                onChange={(points) => {
                  const next = [...sections];
                  next[idx] = { ...sec, points: points.length > 0 ? points : undefined };
                  onChange(next);
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function IconStepsEditor({
  prefix,
  label,
  items,
  publishedItems,
  onChange,
}: {
  prefix: string;
  label: string;
  items: CmsIconStep[];
  publishedItems: CmsIconStep[];
  onChange: (next: CmsIconStep[]) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-fg text-sm font-semibold">{label}</p>
      <div className="grid gap-3 md:grid-cols-3">
        {items.map((item, idx) => (
          <div key={idx} className="border-line bg-canvas space-y-3 rounded-xl border p-3.5">
            <p className="text-subtle text-xs font-semibold">Card #{idx + 1}</p>
            <CmsTextField
              id={`${prefix}-t-${idx}`}
              label="Title"
              value={item.title}
              publishedValue={publishedItems[idx]?.title}
              onChange={(title) => {
                const next = [...items];
                next[idx] = { ...item, title };
                onChange(next);
              }}
            />
            <CmsTextField
              id={`${prefix}-d-${idx}`}
              label="Description"
              multiline
              rows={3}
              value={item.text}
              publishedValue={publishedItems[idx]?.text}
              onChange={(text) => {
                const next = [...items];
                next[idx] = { ...item, text };
                onChange(next);
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function TitleDetailListEditor({
  prefix,
  label,
  items,
  publishedItems,
  onChange,
}: {
  prefix: string;
  label: string;
  items: CmsTitleDetail[];
  publishedItems: CmsTitleDetail[];
  onChange: (next: CmsTitleDetail[]) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-fg text-sm font-semibold">{label}</p>
      <div className="grid gap-3 md:grid-cols-3">
        {items.map((item, idx) => (
          <div key={idx} className="border-line bg-canvas space-y-3 rounded-xl border p-3.5">
            <p className="text-subtle text-xs font-semibold">Highlight #{idx + 1}</p>
            <CmsTextField
              id={`${prefix}-t-${idx}`}
              label="Title"
              value={item.title}
              publishedValue={publishedItems[idx]?.title}
              onChange={(title) => {
                const next = [...items];
                next[idx] = { ...item, title };
                onChange(next);
              }}
            />
            <CmsTextField
              id={`${prefix}-d-${idx}`}
              label="Detail"
              multiline
              rows={3}
              value={item.detail}
              publishedValue={publishedItems[idx]?.detail}
              onChange={(detail) => {
                const next = [...items];
                next[idx] = { ...item, detail };
                onChange(next);
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ContentSectionsEditor({
  category,
  draft,
  published,
  searchQuery,
  issues,
  onChange,
}: {
  category: Exclude<CmsCategoryId, "levels" | "rules" | "history">;
  draft: CmsConfig;
  published: CmsConfig;
  searchQuery: string;
  issues: { path: string; message: string }[];
  onChange: (next: CmsConfig) => void;
}) {
  const c = draft.content;
  const p = published.content;
  const err = (path: string) => issues.find((i) => i.path === path)?.message;

  if (category === "hero") {
    const patchHero = (patch: Partial<typeof c.hero>) =>
      onChange({ ...draft, content: { ...c, hero: { ...c.hero, ...patch } } });

    return (
      <div className="space-y-5">
        {matchesQuery(
          searchQuery,
          "announcement banner pill",
          c.hero.announcementText,
          c.hero.promoPillText,
        ) && (
          <CmsSectionCard
            title="Announcement Banner & Top Promo Pill"
            description="Control site-wide announcements and the hero passport shortcut pill."
            whereUsed={["/", "/jobs", "/recruiters"]}
          >
            <CmsToggle
              id="hero-ann-enabled"
              label="Enable top announcement banner"
              description="Displays an interactive announcement bar above the landing hero."
              checked={c.hero.announcementEnabled}
              publishedChecked={p.hero.announcementEnabled}
              onChange={(announcementEnabled) => patchHero({ announcementEnabled })}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="hero-ann-text"
                label="Announcement banner message"
                value={c.hero.announcementText}
                publishedValue={p.hero.announcementText}
                error={err("content.hero.announcementText")}
                placeholder="e.g. New hiring drive applications open through Sunday"
                onChange={(announcementText) => patchHero({ announcementText })}
              />
              <CmsTextField
                id="hero-ann-href"
                label="Announcement link path or URL"
                value={c.hero.announcementHref}
                publishedValue={p.hero.announcementHref}
                error={err("content.hero.announcementHref")}
                placeholder="/jobs"
                onChange={(announcementHref) => patchHero({ announcementHref })}
              />
            </div>

            <CmsToggle
              id="hero-pill-visible"
              label="Show promo pill above hero headline"
              checked={c.hero.promoPillVisible}
              publishedChecked={p.hero.promoPillVisible}
              onChange={(promoPillVisible) => patchHero({ promoPillVisible })}
            />
            <CmsTextField
              id="hero-pill-text"
              label="Promo pill text"
              value={c.hero.promoPillText}
              publishedValue={p.hero.promoPillText}
              error={err("content.hero.promoPillText")}
              onChange={(promoPillText) => patchHero({ promoPillText })}
            />
          </CmsSectionCard>
        )}

        {matchesQuery(
          searchQuery,
          "headline hero trust",
          c.hero.headlinePrimary,
          c.hero.headlineSecondary,
          ...c.hero.trustPoints,
        ) && (
          <CmsSectionCard
            title="Hero Headlines & Trust Highlights"
            whereUsed={["/ (Hero)", "/recruiters (Hero)"]}
          >
            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="hero-h1-primary"
                label="Primary headline"
                value={c.hero.headlinePrimary}
                publishedValue={p.hero.headlinePrimary}
                error={err("content.hero.headlinePrimary")}
                onChange={(headlinePrimary) => patchHero({ headlinePrimary })}
              />
              <CmsTextField
                id="hero-h1-mobile"
                label="Mobile accent word (optional emphasis)"
                value={c.hero.headlineMobileAccent}
                publishedValue={p.hero.headlineMobileAccent}
                error={err("content.hero.headlineMobileAccent")}
                onChange={(headlineMobileAccent) => patchHero({ headlineMobileAccent })}
              />
            </div>
            <CmsTextField
              id="hero-h1-secondary"
              label="Muted secondary headline"
              value={c.hero.headlineSecondary}
              publishedValue={p.hero.headlineSecondary}
              error={err("content.hero.headlineSecondary")}
              onChange={(headlineSecondary) => patchHero({ headlineSecondary })}
            />
            <CmsStringListEditor
              label="Trust strip points"
              items={c.hero.trustPoints}
              publishedItems={p.hero.trustPoints}
              addLabel="Add point"
              onChange={(trustPoints) => patchHero({ trustPoints })}
            />
          </CmsSectionCard>
        )}

        {matchesQuery(
          searchQuery,
          "fresh browse verified how mobile",
          c.hero.freshHeading,
          c.hero.browseHeading,
          c.hero.howMobileHeading,
          c.hero.verifiedCardTitle,
        ) && (
          <CmsSectionCard
            title="Home Feed, Mobile Steps & Verified Card"
            whereUsed={["/ (Mobile & Desktop)"]}
          >
            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="hero-fresh-h"
                label="Fresh jobs section heading"
                value={c.hero.freshHeading}
                publishedValue={p.hero.freshHeading}
                onChange={(freshHeading) => patchHero({ freshHeading })}
              />
              <CmsTextField
                id="hero-fresh-all"
                label="See all link label"
                value={c.hero.freshSeeAllLabel}
                publishedValue={p.hero.freshSeeAllLabel}
                onChange={(freshSeeAllLabel) => patchHero({ freshSeeAllLabel })}
              />
              <CmsTextField
                id="hero-fresh-empty-t"
                label="No jobs empty title"
                value={c.hero.freshEmptyTitle}
                publishedValue={p.hero.freshEmptyTitle}
                onChange={(freshEmptyTitle) => patchHero({ freshEmptyTitle })}
              />
              <CmsTextField
                id="hero-fresh-empty-cta"
                label="Empty state button text"
                value={c.hero.freshEmptyCta}
                publishedValue={p.hero.freshEmptyCta}
                onChange={(freshEmptyCta) => patchHero({ freshEmptyCta })}
              />
            </div>
            <CmsTextField
              id="hero-fresh-empty-b"
              label="No jobs empty description"
              multiline
              rows={2}
              value={c.hero.freshEmptyBody}
              publishedValue={p.hero.freshEmptyBody}
              onChange={(freshEmptyBody) => patchHero({ freshEmptyBody })}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="hero-browse-h"
                label="Browse by type heading"
                value={c.hero.browseHeading}
                publishedValue={p.hero.browseHeading}
                onChange={(browseHeading) => patchHero({ browseHeading })}
              />
              <CmsTextField
                id="hero-how-mobile-h"
                label="Mobile walkthrough heading"
                value={c.hero.howMobileHeading}
                publishedValue={p.hero.howMobileHeading}
                onChange={(howMobileHeading) => patchHero({ howMobileHeading })}
              />
            </div>

            <IconStepsEditor
              prefix="how-mobile"
              label="Mobile walkthrough steps"
              items={c.hero.howMobileSteps}
              publishedItems={p.hero.howMobileSteps}
              onChange={(howMobileSteps) => patchHero({ howMobileSteps })}
            />

            <div className="grid gap-5 md:grid-cols-3">
              <CmsTextField
                id="hero-how-mobile-cta"
                label="Mobile walkthrough button"
                value={c.hero.howMobileCta}
                publishedValue={p.hero.howMobileCta}
                onChange={(howMobileCta) => patchHero({ howMobileCta })}
              />
              <CmsTextField
                id="hero-verified-t"
                label="Verified employers card title"
                value={c.hero.verifiedCardTitle}
                publishedValue={p.hero.verifiedCardTitle}
                onChange={(verifiedCardTitle) => patchHero({ verifiedCardTitle })}
              />
              <CmsTextField
                id="hero-verified-rep"
                label="Report issue label"
                value={c.hero.verifiedCardReportLabel}
                publishedValue={p.hero.verifiedCardReportLabel}
                onChange={(verifiedCardReportLabel) => patchHero({ verifiedCardReportLabel })}
              />
            </div>
            <CmsTextField
              id="hero-verified-b"
              label="Verified employers card body"
              multiline
              rows={2}
              value={c.hero.verifiedCardBody}
              publishedValue={p.hero.verifiedCardBody}
              onChange={(verifiedCardBody) => patchHero({ verifiedCardBody })}
            />
          </CmsSectionCard>
        )}
      </div>
    );
  }

  if (category === "jobs") {
    const patchJobs = (patch: Partial<typeof c.jobs>) =>
      onChange({ ...draft, content: { ...c, jobs: { ...c.jobs, ...patch } } });

    return (
      <div className="space-y-5">
        {matchesQuery(
          searchQuery,
          "jobs filter empty apply saved",
          c.jobs.jobsPageTitle,
          c.jobs.savedTitle,
          c.jobs.appliedTitle,
        ) && (
          <CmsSectionCard
            title="Jobs, Saved & Applied Page Headings"
            whereUsed={["/jobs", "/jobs/[id]", "/saved", "/applications"]}
          >
            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="jobs-title"
                label="Jobs page title"
                value={c.jobs.jobsPageTitle}
                publishedValue={p.jobs.jobsPageTitle}
                onChange={(jobsPageTitle) => patchJobs({ jobsPageTitle })}
              />
              <CmsTextField
                id="jobs-sub"
                label="Jobs page subtitle"
                value={c.jobs.jobsPageSubtitle}
                publishedValue={p.jobs.jobsPageSubtitle}
                onChange={(jobsPageSubtitle) => patchJobs({ jobsPageSubtitle })}
              />
              <CmsTextField
                id="jobs-empty-t"
                label="Filtered empty title"
                value={c.jobs.jobsEmptyFilteredTitle}
                publishedValue={p.jobs.jobsEmptyFilteredTitle}
                onChange={(jobsEmptyFilteredTitle) => patchJobs({ jobsEmptyFilteredTitle })}
              />
              <CmsTextField
                id="jobs-empty-cta"
                label="Clear filters CTA label"
                value={c.jobs.jobsEmptyFilteredCta}
                publishedValue={p.jobs.jobsEmptyFilteredCta}
                onChange={(jobsEmptyFilteredCta) => patchJobs({ jobsEmptyFilteredCta })}
              />
            </div>
            <CmsTextField
              id="jobs-empty-b"
              label="Filtered empty description"
              value={c.jobs.jobsEmptyFilteredBody}
              publishedValue={p.jobs.jobsEmptyFilteredBody}
              onChange={(jobsEmptyFilteredBody) => patchJobs({ jobsEmptyFilteredBody })}
            />

            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="jobs-detail-apply"
                label="Job detail Apply CTA"
                value={c.jobs.detailApplyCta}
                publishedValue={p.jobs.detailApplyCta}
                onChange={(detailApplyCta) => patchJobs({ detailApplyCta })}
              />
              <CmsTextField
                id="jobs-detail-applied"
                label="Job detail Applied badge"
                value={c.jobs.detailAppliedLabel}
                publishedValue={p.jobs.detailAppliedLabel}
                onChange={(detailAppliedLabel) => patchJobs({ detailAppliedLabel })}
              />
              <CmsTextField
                id="saved-title"
                label="Saved jobs heading"
                value={c.jobs.savedTitle}
                publishedValue={p.jobs.savedTitle}
                onChange={(savedTitle) => patchJobs({ savedTitle })}
              />
              <CmsTextField
                id="saved-empty-t"
                label="Saved empty title"
                value={c.jobs.savedEmptyTitle}
                publishedValue={p.jobs.savedEmptyTitle}
                onChange={(savedEmptyTitle) => patchJobs({ savedEmptyTitle })}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="saved-empty-b"
                label="Saved empty description"
                value={c.jobs.savedEmptyBody}
                publishedValue={p.jobs.savedEmptyBody}
                onChange={(savedEmptyBody) => patchJobs({ savedEmptyBody })}
              />
              <CmsTextField
                id="saved-error-b"
                label="Saved error message"
                value={c.jobs.savedErrorBody}
                publishedValue={p.jobs.savedErrorBody}
                onChange={(savedErrorBody) => patchJobs({ savedErrorBody })}
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="applied-title"
                label="Applied page heading"
                value={c.jobs.appliedTitle}
                publishedValue={p.jobs.appliedTitle}
                onChange={(appliedTitle) => patchJobs({ appliedTitle })}
              />
              <CmsTextField
                id="applied-empty-t"
                label="Applied empty title"
                value={c.jobs.appliedEmptyTitle}
                publishedValue={p.jobs.appliedEmptyTitle}
                onChange={(appliedEmptyTitle) => patchJobs({ appliedEmptyTitle })}
              />
            </div>
            <CmsTextField
              id="applied-empty-b"
              label="Applied empty description"
              value={c.jobs.appliedEmptyBody}
              publishedValue={p.jobs.appliedEmptyBody}
              onChange={(appliedEmptyBody) => patchJobs({ appliedEmptyBody })}
            />
            <CmsTextField
              id="applied-sent-b"
              label="Just-applied confirmation banner text"
              value={c.jobs.appliedSentBannerBody}
              publishedValue={p.jobs.appliedSentBannerBody}
              onChange={(appliedSentBannerBody) => patchJobs({ appliedSentBannerBody })}
            />
          </CmsSectionCard>
        )}

        {matchesQuery(
          searchQuery,
          "status help applied review shortlisted interview selected",
          ...Object.values(c.jobs.statusHelp),
        ) && (
          <CmsSectionCard
            title="Application Status Help Explanations"
            description="Shown to candidates on /applications when no custom recruiter note is set."
            whereUsed={["/applications"]}
          >
            <div className="grid gap-4 md:grid-cols-2">
              {APPLICATION_STATUSES.map((status) => (
                <CmsTextField
                  key={status}
                  id={`status-help-${status}`}
                  label={`${APPLICATION_STATUS_LABELS[status]} (${status})`}
                  multiline
                  rows={2}
                  value={c.jobs.statusHelp[status]}
                  publishedValue={p.jobs.statusHelp[status]}
                  onChange={(val) =>
                    patchJobs({ statusHelp: { ...c.jobs.statusHelp, [status]: val } })
                  }
                />
              ))}
            </div>
          </CmsSectionCard>
        )}
      </div>
    );
  }

  if (category === "passport") {
    const patchPass = (patch: Partial<typeof c.passport>) =>
      onChange({ ...draft, content: { ...c, passport: { ...c.passport, ...patch } } });

    return (
      <div className="space-y-5">
        <CmsSectionCard
          title="Sample Passport & Live Passport Copy"
          description="Supports {{validMonths}} placeholder for automatic rule updates."
          whereUsed={["/passport", "/passport/sample"]}
        >
          <div className="grid gap-5 md:grid-cols-2">
            <CmsTextField
              id="pass-sample-h"
              label="Sample page heading"
              value={c.passport.sampleHeading}
              publishedValue={p.passport.sampleHeading}
              onChange={(sampleHeading) => patchPass({ sampleHeading })}
            />
            <CmsTextField
              id="pass-sample-b"
              label="Sample badge label"
              value={c.passport.sampleBadge}
              publishedValue={p.passport.sampleBadge}
              onChange={(sampleBadge) => patchPass({ sampleBadge })}
            />
          </div>
          <CmsTextField
            id="pass-sample-sub"
            label="Sample subtitle"
            multiline
            rows={2}
            value={c.passport.sampleSubtitle}
            publishedValue={p.passport.sampleSubtitle}
            onChange={(sampleSubtitle) => patchPass({ sampleSubtitle })}
          />
          <div className="grid gap-5 md:grid-cols-2">
            <CmsTextField
              id="pass-sample-cta-t"
              label="Sample CTA card title"
              value={c.passport.sampleCtaTitle}
              publishedValue={p.passport.sampleCtaTitle}
              onChange={(sampleCtaTitle) => patchPass({ sampleCtaTitle })}
            />
            <CmsTextField
              id="pass-sample-cta-btn"
              label="Sample CTA button text"
              value={c.passport.sampleCtaButton}
              publishedValue={p.passport.sampleCtaButton}
              onChange={(sampleCtaButton) => patchPass({ sampleCtaButton })}
            />
          </div>
          <CmsTextField
            id="pass-sample-cta-b"
            label="Sample CTA description"
            multiline
            rows={2}
            value={c.passport.sampleCtaBody}
            publishedValue={p.passport.sampleCtaBody}
            onChange={(sampleCtaBody) => patchPass({ sampleCtaBody })}
          />
        </CmsSectionCard>

        <CmsSectionCard
          title="Passport States, Booking & Profile Privacy"
          whereUsed={["/passport", "/qualify/book", "Apply sidebar"]}
        >
          <div className="grid gap-5 md:grid-cols-2">
            <CmsTextField
              id="pass-unissued-t"
              label="Unissued empty title"
              value={c.passport.unissuedEmptyTitle}
              publishedValue={p.passport.unissuedEmptyTitle}
              onChange={(unissuedEmptyTitle) => patchPass({ unissuedEmptyTitle })}
            />
            <CmsTextField
              id="pass-unissued-cta"
              label="Unissued CTA label"
              value={c.passport.unissuedCtaLabel}
              publishedValue={p.passport.unissuedCtaLabel}
              onChange={(unissuedCtaLabel) => patchPass({ unissuedCtaLabel })}
            />
          </div>
          <CmsTextField
            id="pass-unissued-b"
            label="Unissued empty description"
            multiline
            rows={2}
            hint="Use {{validMonths}} to inject current validity months."
            value={c.passport.unissuedEmptyBody}
            publishedValue={p.passport.unissuedEmptyBody}
            onChange={(unissuedEmptyBody) => patchPass({ unissuedEmptyBody })}
          />
          <div className="grid gap-5 md:grid-cols-2">
            <CmsTextField
              id="pass-awaiting-t"
              label="Awaiting result card heading"
              value={c.passport.awaitingResultTitle}
              publishedValue={p.passport.awaitingResultTitle}
              onChange={(awaitingResultTitle) => patchPass({ awaitingResultTitle })}
            />
            <CmsTextField
              id="pass-upcoming-t"
              label="Upcoming round card heading"
              value={c.passport.upcomingBookingTitle}
              publishedValue={p.passport.upcomingBookingTitle}
              onChange={(upcomingBookingTitle) => patchPass({ upcomingBookingTitle })}
            />
            <CmsTextField
              id="pass-skill-row"
              label="Add skill link label"
              value={c.passport.addSkillRowLabel}
              publishedValue={p.passport.addSkillRowLabel}
              onChange={(addSkillRowLabel) => patchPass({ addSkillRowLabel })}
            />
            <CmsTextField
              id="pass-levels-h"
              label="Levels guide heading"
              value={c.passport.levelsGuideHeading}
              publishedValue={p.passport.levelsGuideHeading}
              onChange={(levelsGuideHeading) => patchPass({ levelsGuideHeading })}
            />
            <CmsTextField
              id="pass-book-h"
              label="Booking page heading"
              value={c.passport.bookingHeading}
              publishedValue={p.passport.bookingHeading}
              onChange={(bookingHeading) => patchPass({ bookingHeading })}
            />
            <CmsTextField
              id="pass-book-fail"
              label="Below pass mark note"
              value={c.passport.bookingFailureNote}
              publishedValue={p.passport.bookingFailureNote}
              onChange={(bookingFailureNote) => patchPass({ bookingFailureNote })}
            />
          </div>
          <CmsTextField
            id="pass-lock-note"
            label="Profile privacy notice"
            value={c.passport.profileAsideLockNote}
            publishedValue={p.passport.profileAsideLockNote}
            onChange={(profileAsideLockNote) => patchPass({ profileAsideLockNote })}
          />
        </CmsSectionCard>
      </div>
    );
  }

  if (category === "recruiters") {
    const patchRec = (patch: Partial<typeof c.recruiters>) =>
      onChange({ ...draft, content: { ...c, recruiters: { ...c.recruiters, ...patch } } });

    return (
      <div className="space-y-5">
        {matchesQuery(
          searchQuery,
          "value props levels passport",
          c.recruiters.levelsTitle,
          c.recruiters.passportTitle,
        ) && (
          <CmsSectionCard
            title="Value Props, Levels & Passport Showcase"
            description="Supports {{reattemptDays}}, {{validMonths}}, and {{applicationsPerPassport}} tokens."
            whereUsed={["/", "/recruiters"]}
          >
            <IconStepsEditor
              prefix="rec-vp"
              label="Three value props"
              items={c.recruiters.valueProps}
              publishedItems={p.recruiters.valueProps}
              onChange={(valueProps) => patchRec({ valueProps })}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="rec-levels-t"
                label="Levels section title"
                value={c.recruiters.levelsTitle}
                publishedValue={p.recruiters.levelsTitle}
                onChange={(levelsTitle) => patchRec({ levelsTitle })}
              />
              <CmsTextField
                id="rec-levels-r"
                label="Levels muted continuation"
                value={c.recruiters.levelsRest}
                publishedValue={p.recruiters.levelsRest}
                onChange={(levelsRest) => patchRec({ levelsRest })}
              />
              <CmsTextField
                id="rec-pass-t"
                label="Passport section title"
                value={c.recruiters.passportTitle}
                publishedValue={p.recruiters.passportTitle}
                onChange={(passportTitle) => patchRec({ passportTitle })}
              />
              <CmsTextField
                id="rec-pass-r"
                label="Passport muted continuation"
                value={c.recruiters.passportRest}
                publishedValue={p.recruiters.passportRest}
                onChange={(passportRest) => patchRec({ passportRest })}
              />
            </div>
            <CmsTextField
              id="rec-pass-sub"
              label="Passport section subtitle"
              value={c.recruiters.passportSubtitle}
              publishedValue={p.recruiters.passportSubtitle}
              onChange={(passportSubtitle) => patchRec({ passportSubtitle })}
            />
            <IconStepsEditor
              prefix="rec-earns"
              label="What your passport earns (3 highlights)"
              items={c.recruiters.passportEarns}
              publishedItems={p.recruiters.passportEarns}
              onChange={(passportEarns) => patchRec({ passportEarns })}
            />
          </CmsSectionCard>
        )}

        {matchesQuery(
          searchQuery,
          "hiring proof employers final cta",
          c.recruiters.hiringTitle,
          c.recruiters.finalCtaHeadline,
        ) && (
          <CmsSectionCard
            title="Employer Hiring Proof & Final CTA Banner"
            whereUsed={["/", "/recruiters"]}
          >
            <div className="grid gap-5 md:grid-cols-2">
              <CmsTextField
                id="rec-hire-t"
                label="Hiring section title"
                value={c.recruiters.hiringTitle}
                publishedValue={p.recruiters.hiringTitle}
                onChange={(hiringTitle) => patchRec({ hiringTitle })}
              />
              <CmsTextField
                id="rec-hire-r"
                label="Hiring muted continuation"
                value={c.recruiters.hiringRest}
                publishedValue={p.recruiters.hiringRest}
                onChange={(hiringRest) => patchRec({ hiringRest })}
              />
            </div>
            <CmsTextField
              id="rec-hire-b"
              label="Hiring section body"
              multiline
              rows={2}
              value={c.recruiters.hiringBody}
              publishedValue={p.recruiters.hiringBody}
              onChange={(hiringBody) => patchRec({ hiringBody })}
            />
            <TitleDetailListEditor
              prefix="rec-hire-pts"
              label="Hiring feature cards"
              items={c.recruiters.hiringPoints}
              publishedItems={p.recruiters.hiringPoints}
              onChange={(hiringPoints) => patchRec({ hiringPoints })}
            />
            <div className="grid gap-5 md:grid-cols-3">
              <CmsTextField
                id="rec-final-h"
                label="Final CTA bold headline"
                value={c.recruiters.finalCtaHeadline}
                publishedValue={p.recruiters.finalCtaHeadline}
                onChange={(finalCtaHeadline) => patchRec({ finalCtaHeadline })}
              />
              <CmsTextField
                id="rec-final-m"
                label="Final CTA muted line"
                value={c.recruiters.finalCtaMuted}
                publishedValue={p.recruiters.finalCtaMuted}
                onChange={(finalCtaMuted) => patchRec({ finalCtaMuted })}
              />
              <CmsTextField
                id="rec-final-btn"
                label="Final CTA secondary button"
                value={c.recruiters.finalCtaSecondaryButton}
                publishedValue={p.recruiters.finalCtaSecondaryButton}
                onChange={(finalCtaSecondaryButton) => patchRec({ finalCtaSecondaryButton })}
              />
            </div>
          </CmsSectionCard>
        )}

        {matchesQuery(
          searchQuery,
          "faq questions answers",
          c.recruiters.faqTitle,
          ...c.recruiters.faqs.flatMap((f) => [f.q, f.a]),
        ) && (
          <CmsSectionCard
            title="FAQs"
            description="Supports {{reattemptDays}}, {{validMonths}}, {{applicationsPerPassport}}, and {{passMark1}}/{{passMark2}}/{{passMark3}} inside answers."
            whereUsed={["/", "/recruiters"]}
          >
            <div className="grid gap-5 md:grid-cols-3">
              <CmsTextField
                id="rec-faq-t"
                label="FAQ title"
                value={c.recruiters.faqTitle}
                publishedValue={p.recruiters.faqTitle}
                onChange={(faqTitle) => patchRec({ faqTitle })}
              />
              <CmsTextField
                id="rec-faq-r"
                label="FAQ muted rest"
                value={c.recruiters.faqRest}
                publishedValue={p.recruiters.faqRest}
                onChange={(faqRest) => patchRec({ faqRest })}
              />
              <CmsTextField
                id="rec-faq-sub"
                label="FAQ subtitle"
                value={c.recruiters.faqSubtitle}
                publishedValue={p.recruiters.faqSubtitle}
                onChange={(faqSubtitle) => patchRec({ faqSubtitle })}
              />
            </div>
            <FaqEditorList
              items={c.recruiters.faqs}
              publishedItems={p.recruiters.faqs}
              onChange={(faqs) => patchRec({ faqs })}
            />
          </CmsSectionCard>
        )}
      </div>
    );
  }

  // category === "footer"
  const patchFooter = (patch: Partial<typeof c.footer>) =>
    onChange({ ...draft, content: { ...c, footer: { ...c.footer, ...patch } } });
  const patchLegal = (patch: Partial<typeof c.legal>) =>
    onChange({ ...draft, content: { ...c, legal: { ...c.legal, ...patch } } });

  return (
    <div className="space-y-5">
      <CmsSectionCard
        title="Footer & Global Support Email"
        whereUsed={[
          "Global Footer",
          "/qualify/[code]",
          "/jobs/[id] report link",
          "/privacy",
          "/terms",
        ]}
      >
        <div className="grid gap-5 md:grid-cols-2">
          <CmsTextField
            id="foot-brand"
            label="Brand name"
            value={c.footer.brandName}
            publishedValue={p.footer.brandName}
            onChange={(brandName) => patchFooter({ brandName })}
          />
          <CmsTextField
            id="foot-email"
            label="Support contact email"
            type="email"
            value={c.footer.supportEmail}
            publishedValue={p.footer.supportEmail}
            error={err("content.footer.supportEmail")}
            onChange={(supportEmail) => patchFooter({ supportEmail })}
          />
          <CmsTextField
            id="foot-copy"
            label="Copyright owner"
            value={c.footer.copyrightOwner}
            publishedValue={p.footer.copyrightOwner}
            onChange={(copyrightOwner) => patchFooter({ copyrightOwner })}
          />
          <CmsTextField
            id="foot-right"
            label="Right-hand note"
            value={c.footer.rightNote}
            publishedValue={p.footer.rightNote}
            onChange={(rightNote) => patchFooter({ rightNote })}
          />
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          <CmsTextField
            id="foot-t-pre"
            label="Tagline prefix"
            value={c.footer.taglinePrefix}
            publishedValue={p.footer.taglinePrefix}
            onChange={(taglinePrefix) => patchFooter({ taglinePrefix })}
          />
          <CmsTextField
            id="foot-t-strong"
            label="Tagline highlight"
            value={c.footer.taglineStrong}
            publishedValue={p.footer.taglineStrong}
            onChange={(taglineStrong) => patchFooter({ taglineStrong })}
          />
          <CmsTextField
            id="foot-t-suf"
            label="Tagline suffix"
            value={c.footer.taglineSuffix}
            publishedValue={p.footer.taglineSuffix}
            onChange={(taglineSuffix) => patchFooter({ taglineSuffix })}
          />
        </div>
      </CmsSectionCard>

      <CmsSectionCard title="Privacy Policy Document" whereUsed={["/privacy"]}>
        <div className="grid gap-5 md:grid-cols-2">
          <CmsTextField
            id="priv-title"
            label="Privacy page title"
            value={c.legal.privacyTitle}
            publishedValue={p.legal.privacyTitle}
            onChange={(privacyTitle) => patchLegal({ privacyTitle })}
          />
          <CmsTextField
            id="priv-updated"
            label="Last updated label"
            value={c.legal.privacyUpdated}
            publishedValue={p.legal.privacyUpdated}
            onChange={(privacyUpdated) => patchLegal({ privacyUpdated })}
          />
        </div>
        <CmsTextField
          id="priv-note"
          label="Contact note below title"
          value={c.legal.privacyNote}
          publishedValue={p.legal.privacyNote}
          onChange={(privacyNote) => patchLegal({ privacyNote })}
        />
        <LegalSectionList
          prefix="priv"
          title="Privacy Policy"
          sections={c.legal.privacySections}
          publishedSections={p.legal.privacySections}
          onChange={(privacySections) => patchLegal({ privacySections })}
        />
      </CmsSectionCard>

      <CmsSectionCard title="Terms of Service Document" whereUsed={["/terms"]}>
        <div className="grid gap-5 md:grid-cols-2">
          <CmsTextField
            id="terms-title"
            label="Terms page title"
            value={c.legal.termsTitle}
            publishedValue={p.legal.termsTitle}
            onChange={(termsTitle) => patchLegal({ termsTitle })}
          />
          <CmsTextField
            id="terms-updated"
            label="Last updated label"
            value={c.legal.termsUpdated}
            publishedValue={p.legal.termsUpdated}
            onChange={(termsUpdated) => patchLegal({ termsUpdated })}
          />
        </div>
        <CmsTextField
          id="terms-note"
          label="Contact note below title"
          value={c.legal.termsNote}
          publishedValue={p.legal.termsNote}
          onChange={(termsNote) => patchLegal({ termsNote })}
        />
        <LegalSectionList
          prefix="terms"
          title="Terms of Service"
          sections={c.legal.termsSections}
          publishedSections={p.legal.termsSections}
          onChange={(termsSections) => patchLegal({ termsSections })}
        />
      </CmsSectionCard>
    </div>
  );
}
