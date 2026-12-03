"use client";

import { useEffect, useState } from "react";
import { Check, Eye, X } from "lucide-react";
import AnnouncementBanner from "@/components/landing/AnnouncementBanner";
import PassportCard from "@/components/passport/PassportCard";
import FaqList from "@/components/recruiters/FaqList";
import {
  formatCmsTemplate,
  levelLimitsSummary,
  passMarkText,
  sortedLevels,
} from "@/lib/cms/helpers";
import { buildSamplePassport } from "@/lib/passport/sample";
import { roundFormatFor } from "@/lib/qualify/rules";
import type { CmsConfig } from "@/lib/cms/types";

type PreviewTab = "hero" | "levels" | "passport" | "faqs" | "legal";

export default function CmsPreviewModal({
  open,
  draft,
  hasUnpublishedChanges,
  onClose,
}: {
  open: boolean;
  draft: CmsConfig;
  hasUnpublishedChanges: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<PreviewTab>("hero");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const orderedLevels = sortedLevels(draft.levels);
  const formatMap = roundFormatFor(draft.rules, orderedLevels);
  const samplePassport = buildSamplePassport(draft.rules);
  const resolvedFaqs = draft.content.recruiters.faqs.map((item) => ({
    q: formatCmsTemplate(item.q, draft),
    a: formatCmsTemplate(item.a, draft),
  }));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cms-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 md:p-6"
    >
      <div className="border-line bg-surface flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <header className="border-line bg-canvas flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-6">
          <div className="flex items-center gap-2.5">
            <Eye size={18} className="text-accent shrink-0" aria-hidden />
            <div>
              <h2 id="cms-preview-title" className="text-fg text-base font-bold">
                CMS Draft Preview
              </h2>
              <p className="text-subtle text-xs">
                {hasUnpublishedChanges
                  ? "Previewing unpublished draft values — live users will see these only after you Publish."
                  : "Draft matches the currently published website."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="border-line text-fg hover:bg-surface grid h-9 w-9 place-items-center rounded-xl border"
          >
            <X size={18} aria-hidden />
          </button>
        </header>

        <nav
          aria-label="Preview sections"
          className="border-line bg-surface flex gap-1 overflow-x-auto border-b px-4 py-2 md:px-6"
        >
          {(
            [
              { id: "hero", label: "Home & Hero" },
              { id: "levels", label: "Levels & Rules" },
              { id: "passport", label: "Passport Card" },
              { id: "faqs", label: "FAQs & Footer" },
              { id: "legal", label: "Privacy & Terms" },
            ] as { id: PreviewTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === t.id ? "bg-fg text-canvas" : "text-subtle hover:bg-canvas hover:text-fg"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {tab === "hero" && (
            <div className="space-y-6">
              <div className="border-line overflow-hidden rounded-2xl border">
                <AnnouncementBanner
                  dismissible={false}
                  enabled={draft.content.hero.announcementEnabled}
                  text={draft.content.hero.announcementText}
                  href={draft.content.hero.announcementHref}
                />
                <div className="bg-canvas p-6 md:p-8">
                  {draft.content.hero.promoPillVisible && (
                    <span className="border-line bg-surface text-fg inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium">
                      {draft.content.hero.promoPillText} →
                    </span>
                  )}
                  <h3 className="text-fg mt-4 text-3xl leading-tight font-bold tracking-tight md:text-5xl">
                    {draft.content.hero.headlinePrimary}{" "}
                    <span className="text-muted">{draft.content.hero.headlineSecondary}</span>
                  </h3>
                  <ul className="text-subtle mt-5 flex flex-wrap gap-4 text-sm">
                    {draft.content.hero.trustPoints.map((pt) => (
                      <li key={pt} className="flex items-center gap-1.5">
                        <Check size={14} className="text-success shrink-0" aria-hidden />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border-line bg-canvas rounded-2xl border p-5">
                <p className="text-subtle text-xs font-semibold uppercase">Verified Card & Feed</p>
                <p className="text-fg mt-2 text-lg font-bold">
                  {draft.content.hero.verifiedCardTitle}
                </p>
                <p className="text-subtle mt-1 text-sm">{draft.content.hero.verifiedCardBody}</p>
              </div>
            </div>
          )}

          {tab === "levels" && (
            <div className="space-y-5">
              <div className="border-line bg-canvas rounded-2xl border p-5">
                <h3 className="text-fg text-lg font-bold">
                  {draft.content.recruiters.levelsTitle}{" "}
                  <span className="text-muted">{draft.content.recruiters.levelsRest}</span>
                </h3>
                <p className="text-subtle mt-1 text-sm">{levelLimitsSummary(orderedLevels)}</p>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {orderedLevels.map((lvl) => (
                  <div key={lvl.level} className="border-line bg-canvas rounded-2xl border p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-fg font-bold">
                        Level {lvl.level} · {lvl.name}
                      </span>
                      <span className="bg-accent-soft text-accent rounded-full px-2.5 py-0.5 text-xs font-semibold">
                        Pass {passMarkText(lvl)}
                      </span>
                    </div>
                    <p className="text-subtle mt-1.5 text-sm">{lvl.paySummary}</p>
                    <p className="text-subtle mt-1 text-xs">
                      {lvl.where} · {lvl.roundMinutes} min
                    </p>
                    <ul className="text-fg mt-3 space-y-1 text-xs">
                      {lvl.perks.map((pk) => (
                        <li key={pk}>· {pk}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="border-line bg-canvas grid gap-4 rounded-2xl border p-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-subtle text-xs">Cooldown / Validity / Apps</p>
                  <p className="text-fg mt-1 font-semibold">
                    {draft.rules.reattemptDays}d wait · {draft.rules.passportValidMonths}m valid ·{" "}
                    {draft.rules.applicationsPerPassport} apps
                  </p>
                </div>
                <div>
                  <p className="text-subtle text-xs">Online Round</p>
                  <p className="text-fg mt-1 font-semibold">
                    {formatMap.ONLINE.minutes} min · {formatMap.ONLINE.questions} Qs ·{" "}
                    {draft.rules.onlineRound.slots.length} slots
                  </p>
                </div>
                <div>
                  <p className="text-subtle text-xs">PW Centre Round</p>
                  <p className="text-fg mt-1 font-semibold">
                    {formatMap.CENTRE.minutes} min · {formatMap.CENTRE.questions} Qs ·{" "}
                    {draft.rules.centreRound.slots.length} slots
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === "passport" && (
            <div className="mx-auto max-w-md space-y-4">
              <div className="text-center">
                <h3 className="text-fg text-xl font-bold">
                  {draft.content.passport.sampleHeading}
                </h3>
                <p className="text-subtle mt-1 text-sm">{draft.content.passport.sampleSubtitle}</p>
              </div>
              <PassportCard passport={samplePassport} levels={orderedLevels} sample />
            </div>
          )}

          {tab === "faqs" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-fg text-2xl font-bold">
                  {draft.content.recruiters.faqTitle}{" "}
                  <span className="text-muted">{draft.content.recruiters.faqRest}</span>
                </h3>
                <p className="text-subtle mt-1 text-sm">{draft.content.recruiters.faqSubtitle}</p>
                <div className="mt-4">
                  <FaqList items={resolvedFaqs} />
                </div>
              </div>

              <div className="border-line bg-canvas rounded-2xl border p-5">
                <p className="text-fg font-semibold">{draft.content.footer.brandName}</p>
                <p className="text-subtle mt-1 text-sm">
                  {draft.content.footer.taglinePrefix}{" "}
                  <strong className="text-fg">{draft.content.footer.taglineStrong}</strong>{" "}
                  {draft.content.footer.taglineSuffix}
                </p>
                <p className="text-subtle mt-3 text-xs">
                  © 2026 {draft.content.footer.copyrightOwner} · {draft.content.footer.supportEmail}{" "}
                  · {draft.content.footer.rightNote}
                </p>
              </div>
            </div>
          )}

          {tab === "legal" && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="border-line bg-canvas rounded-2xl border p-5">
                <h3 className="text-fg text-lg font-bold">{draft.content.legal.privacyTitle}</h3>
                <p className="text-subtle text-xs">
                  Last updated {draft.content.legal.privacyUpdated}
                </p>
                <div className="mt-4 space-y-3 text-sm">
                  {draft.content.legal.privacySections.map((s) => (
                    <div key={s.heading}>
                      <p className="text-fg font-semibold">{s.heading}</p>
                      {s.body && <p className="text-subtle mt-0.5 text-xs">{s.body}</p>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-line bg-canvas rounded-2xl border p-5">
                <h3 className="text-fg text-lg font-bold">{draft.content.legal.termsTitle}</h3>
                <p className="text-subtle text-xs">
                  Last updated {draft.content.legal.termsUpdated}
                </p>
                <div className="mt-4 space-y-3 text-sm">
                  {draft.content.legal.termsSections.map((s) => (
                    <div key={s.heading}>
                      <p className="text-fg font-semibold">{s.heading}</p>
                      {s.body && <p className="text-subtle mt-0.5 text-xs">{s.body}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
