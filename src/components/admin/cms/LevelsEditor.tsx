"use client";

import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import {
  CmsSectionCard,
  CmsStringListEditor,
  CmsTextField,
  PublishedComparisonNote,
} from "@/components/admin/cms/CmsFieldRow";
import { passMarkText, sortedLevels } from "@/lib/cms/helpers";
import type { CmsLevelConfig, PassMarkMode } from "@/lib/cms/types";

function parseNonNegInt(raw: string, fallback: number): number {
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function lpaDisplay(inr: number | null): string {
  if (inr === null) return "";
  return String(Number((inr / 100_000).toFixed(2)));
}

function reindexLevels(list: CmsLevelConfig[]): CmsLevelConfig[] {
  return list.map((item, idx) => {
    const isLast = idx === list.length - 1;
    const prevSalary = idx > 0 ? (list[idx - 1]?.salaryMaxInr ?? 350_000) : 350_000;
    const prevStipend = idx > 0 ? (list[idx - 1]?.stipendMaxInr ?? 10_000) : 10_000;
    return {
      ...item,
      level: idx + 1,
      salaryMaxInr: isLast ? null : (item.salaryMaxInr ?? prevSalary + 250_000),
      stipendMaxInr: isLast ? null : (item.stipendMaxInr ?? prevStipend + 10_000),
    };
  });
}

function formatLpaValue(inr: number | null): string {
  if (inr === null) return "";
  return String(Number((inr / 100_000).toFixed(2)).toString());
}

function fullTimeRange(
  lvl: CmsLevelConfig,
  idx: number,
  ordered: readonly CmsLevelConfig[],
): string {
  const prev = idx > 0 ? (ordered[idx - 1]?.salaryMaxInr ?? null) : null;
  if (idx === 0 && lvl.salaryMaxInr !== null)
    return `Up to ₹${formatLpaValue(lvl.salaryMaxInr)} LPA`;
  if (lvl.salaryMaxInr === null) return `Above ₹${formatLpaValue(prev)} LPA`;
  return `₹${formatLpaValue(prev)}–${formatLpaValue(lvl.salaryMaxInr)} LPA`;
}

function internshipRange(
  lvl: CmsLevelConfig,
  idx: number,
  ordered: readonly CmsLevelConfig[],
): string {
  const prev = idx > 0 ? (ordered[idx - 1]?.stipendMaxInr ?? null) : null;
  const fmt = (v: number | null) => (v === null ? "" : `₹${v.toLocaleString("en-IN")}`);
  if (idx === 0 && lvl.stipendMaxInr !== null) return `Up to ${fmt(lvl.stipendMaxInr)}/mo`;
  if (lvl.stipendMaxInr === null) return `Above ${fmt(prev)}/mo`;
  return `${fmt(prev)}–${fmt(lvl.stipendMaxInr)}/mo`;
}

export default function LevelsEditor({
  levels,
  publishedLevels,
  issues,
  onChange,
}: {
  levels: CmsLevelConfig[];
  publishedLevels: CmsLevelConfig[];
  issues: { path: string; message: string }[];
  onChange: (next: CmsLevelConfig[]) => void;
}) {
  const ordered = sortedLevels(levels);
  const levelIssues = issues.filter((i) => i.path.startsWith("levels"));

  function updateLevel(index: number, patch: Partial<CmsLevelConfig>) {
    const next = ordered.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChange(next);
  }

  function addLevel() {
    if (ordered.length >= 6) return;
    const nextNum = ordered.length + 1;
    const prev = ordered[ordered.length - 1];
    const prevPrev = ordered[ordered.length - 2];
    const baseSalary = prevPrev?.salaryMaxInr ?? 350_000;
    const prevCapSalary = prev?.salaryMaxInr ?? baseSalary + 250_000;
    const prevCapStipend = prev?.stipendMaxInr ?? (prevPrev?.stipendMaxInr ?? 10_000) + 10_000;

    // Make the previous top tier bounded so the new top tier sits strictly above it.
    const nextList: CmsLevelConfig[] = ordered.map((item, i) =>
      i === ordered.length - 1
        ? {
            ...item,
            salaryMaxInr: prevCapSalary,
            stipendMaxInr: prevCapStipend,
          }
        : item,
    );

    const prevLpa = Number((prevCapSalary / 100_000).toFixed(1).replace(/\.0$/, ""));
    const newMinScore = Math.min(100, (prev?.minScore ?? 61) + 10);

    nextList.push({
      level: nextNum,
      name: `Tier ${nextNum}`,
      minScore: newMinScore,
      passMarkMode: prev?.passMarkMode ?? "at_least",
      salaryMaxInr: null,
      stipendMaxInr: null,
      roundMinutes: prev?.roundMinutes ?? 60,
      online: false,
      where: "PW centre round",
      paySummary: `Above ₹${prevLpa} LPA`,
      rolesSummary: "Senior specialist & leadership roles",
      salaryLabel: `Above ₹${prevLpa} LPA`,
      stipendLabel: `Above ₹${prevCapStipend.toLocaleString("en-IN")}/mo`,
      drivesLabel: "Priority partner drives",
      perks: [
        `Eligible for roles above ₹${prevLpa} LPA`,
        "Includes all lower level jobs and internships",
      ],
    });

    onChange(reindexLevels(nextList));
  }

  function removeLevel(index: number) {
    if (ordered.length <= 2) return;
    const filtered = ordered.filter((_, i) => i !== index);
    onChange(reindexLevels(filtered));
  }

  return (
    <div className="space-y-5">
      <CmsSectionCard
        title="Levels & Thresholds"
        description="Pay thresholds map each job to a qualification level. Candidates pass a level to unlock jobs at or below it."
      >
        <div className="grid [grid-template-columns:repeat(auto-fit,minmax(210px,1fr))] gap-3">
          {ordered.map((lvl, idx) => (
            <div key={lvl.level} className="border-line bg-canvas rounded-xl border p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-fg text-sm font-semibold">
                  Level {lvl.level} · {lvl.name}
                </p>
                <span className="text-accent shrink-0 text-xs font-semibold">
                  Pass {passMarkText(lvl)}
                </span>
              </div>
              <dl className="mt-2.5 space-y-1 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-subtle">Full-time</dt>
                  <dd className="text-fg font-medium tabular-nums">
                    {fullTimeRange(lvl, idx, ordered)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-subtle">Internship</dt>
                  <dd className="text-fg font-medium tabular-nums">
                    {internshipRange(lvl, idx, ordered)}
                  </dd>
                </div>
              </dl>
              <p className="border-line text-subtle mt-2.5 border-t pt-2 text-xs">
                {lvl.roundMinutes} min · {lvl.online ? "Online or PW centre" : "PW centre only"}
              </p>
            </div>
          ))}
        </div>
        <p className="text-subtle text-xs">
          For internships with a PPO, the higher of stipend or PPO CTC determines the level.
        </p>

        {levelIssues.length > 0 && (
          <div
            role="alert"
            className="border-danger/30 bg-danger-soft text-danger flex items-start gap-2.5 rounded-xl border p-3.5 text-sm"
          >
            <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">Fix threshold validation errors before saving:</p>
              <ul className="mt-1 list-disc pl-4 text-xs">
                {levelIssues.map((issue, idx) => (
                  <li key={`${issue.path}-${idx}`}>{issue.message}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-subtle text-sm">
            {ordered.length} qualification {ordered.length === 1 ? "level" : "levels"} configured
            (min 2, max 6).
          </p>
          <button
            type="button"
            disabled={ordered.length >= 6}
            onClick={addLevel}
            className="bg-fg text-canvas inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus size={16} aria-hidden />
            Add Level {ordered.length + 1}
          </button>
        </div>
      </CmsSectionCard>

      {ordered.map((lvl, idx) => {
        const pub = publishedLevels.find((p) => p.level === lvl.level);
        const isLast = idx === ordered.length - 1;
        const issuePrefix = `levels.${idx}.`;
        const fieldError = (field: string) =>
          issues.find((i) => i.path === `${issuePrefix}${field}`)?.message;

        return (
          <section key={lvl.level} className="border-line bg-surface rounded-2xl border p-4 md:p-6">
            <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-fg text-base font-bold">
                    Level {lvl.level} — {lvl.name || `Level ${lvl.level}`}
                  </h3>
                  {pub && JSON.stringify(pub) !== JSON.stringify(lvl) && (
                    <span className="bg-accent-soft text-accent rounded-full px-2 py-0.5 text-[11px] font-semibold">
                      Edited in draft
                    </span>
                  )}
                  {!pub && (
                    <span className="bg-success-soft text-success rounded-full px-2 py-0.5 text-[11px] font-semibold">
                      New level in draft
                    </span>
                  )}
                </div>
                <p className="text-subtle mt-1 text-xs">
                  Pass {passMarkText(lvl)} · {lvl.roundMinutes} min ·{" "}
                  {lvl.online ? "Online or PW centre" : "PW centre only"}
                </p>
              </div>

              <button
                type="button"
                disabled={ordered.length <= 2}
                onClick={() => removeLevel(idx)}
                className="border-line text-subtle hover:text-danger hover:border-danger/40 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Trash2 size={14} aria-hidden />
                Remove level
              </button>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <CmsTextField
                id={`lvl-${lvl.level}-name`}
                label="Display name"
                value={lvl.name}
                publishedValue={pub?.name}
                error={fieldError("name")}
                onChange={(v) => updateLevel(idx, { name: v })}
              />

              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-fg text-sm font-semibold">Pass mark threshold (%)</span>
                  <span className="text-subtle text-xs">Grading & eligibility</span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    aria-label={`Level ${lvl.level} minimum score`}
                    value={lvl.minScore}
                    onChange={(e) =>
                      updateLevel(idx, {
                        minScore: Math.min(100, parseNonNegInt(e.target.value, lvl.minScore)),
                      })
                    }
                    className="ui-input h-10 w-24 text-[14px]"
                  />
                  <div
                    role="radiogroup"
                    aria-label={`Level ${lvl.level} pass mark rule`}
                    className="border-line bg-canvas inline-flex rounded-xl border p-1"
                  >
                    {(
                      [
                        { id: "at_least", label: "At least (% or more)" },
                        { id: "more_than", label: `More than (${Math.max(0, lvl.minScore - 1)}%)` },
                      ] as { id: PassMarkMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={lvl.passMarkMode === opt.id}
                        onClick={() => updateLevel(idx, { passMarkMode: opt.id })}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          lvl.passMarkMode === opt.id
                            ? "bg-fg text-canvas"
                            : "text-subtle hover:text-fg"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                {fieldError("minScore") && (
                  <p role="alert" className="text-danger mt-1 text-xs font-medium">
                    {fieldError("minScore")}
                  </p>
                )}
                {pub && (
                  <PublishedComparisonNote
                    publishedValue={`${pub.minScore}% (${pub.passMarkMode})`}
                    draftValue={`${lvl.minScore}% (${lvl.passMarkMode})`}
                  />
                )}
              </div>

              {isLast ? (
                <div className="border-line bg-canvas rounded-xl border p-3.5 md:col-span-2">
                  <p className="text-fg text-sm font-semibold">Highest tier pay thresholds</p>
                  <p className="text-subtle mt-0.5 text-xs">
                    As the highest level, Level {lvl.level} automatically applies to all jobs paying
                    above Level {lvl.level - 1}&apos;s maximum salary or stipend.
                  </p>
                </div>
              ) : (
                <>
                  <CmsTextField
                    id={`lvl-${lvl.level}-salary`}
                    label="Full-time max annual salary (LPA)"
                    whereUsed="Auto-levels jobs up to this CTC"
                    type="number"
                    step={0.5}
                    min={0.5}
                    value={lpaDisplay(lvl.salaryMaxInr)}
                    publishedValue={pub ? lpaDisplay(pub.salaryMaxInr) : undefined}
                    error={fieldError("salaryMaxInr")}
                    hint={`Equals ₹${(lvl.salaryMaxInr ?? 0).toLocaleString("en-IN")} / year`}
                    onChange={(v) => {
                      const n = Number(v);
                      if (!Number.isFinite(n) || n <= 0) return;
                      updateLevel(idx, { salaryMaxInr: Math.round(n * 100_000) });
                    }}
                  />
                  <CmsTextField
                    id={`lvl-${lvl.level}-stipend`}
                    label="Internship max monthly stipend (INR)"
                    whereUsed="Auto-levels internships up to this stipend"
                    type="number"
                    step={1000}
                    min={1000}
                    value={lvl.stipendMaxInr ?? 0}
                    publishedValue={pub?.stipendMaxInr}
                    error={fieldError("stipendMaxInr")}
                    onChange={(v) =>
                      updateLevel(idx, {
                        stipendMaxInr: parseNonNegInt(v, lvl.stipendMaxInr ?? 10_000),
                      })
                    }
                  />
                </>
              )}

              <CmsTextField
                id={`lvl-${lvl.level}-minutes`}
                label="Round duration (minutes)"
                type="number"
                min={15}
                max={240}
                value={lvl.roundMinutes}
                publishedValue={pub?.roundMinutes}
                error={fieldError("roundMinutes")}
                onChange={(v) =>
                  updateLevel(idx, { roundMinutes: parseNonNegInt(v, lvl.roundMinutes) })
                }
              />

              <div className="min-w-0">
                <span className="text-fg block text-sm font-semibold">Qualification format</span>
                <div
                  role="radiogroup"
                  aria-label={`Level ${lvl.level} round mode`}
                  className="border-line bg-canvas mt-1.5 inline-flex rounded-xl border p-1"
                >
                  {[
                    { online: true, label: "Online or PW centre" },
                    { online: false, label: "PW centre only" },
                  ].map((opt) => (
                    <button
                      key={String(opt.online)}
                      type="button"
                      role="radio"
                      aria-checked={lvl.online === opt.online}
                      onClick={() => updateLevel(idx, { online: opt.online })}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        lvl.online === opt.online
                          ? "bg-fg text-canvas"
                          : "text-subtle hover:text-fg"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {pub && (
                  <PublishedComparisonNote publishedValue={pub.online} draftValue={lvl.online} />
                )}
              </div>

              <CmsTextField
                id={`lvl-${lvl.level}-where`}
                label="Where you qualify label"
                whereUsed="Job cards & /recruiters"
                value={lvl.where}
                publishedValue={pub?.where}
                error={fieldError("where")}
                onChange={(v) => updateLevel(idx, { where: v })}
              />
              <CmsTextField
                id={`lvl-${lvl.level}-paySummary`}
                label="Pay summary text"
                whereUsed="/passport LevelsGuide"
                value={lvl.paySummary}
                publishedValue={pub?.paySummary}
                error={fieldError("paySummary")}
                onChange={(v) => updateLevel(idx, { paySummary: v })}
              />
              <CmsTextField
                id={`lvl-${lvl.level}-roles`}
                label="Roles summary"
                whereUsed="/recruiters Levels table"
                value={lvl.rolesSummary}
                publishedValue={pub?.rolesSummary}
                error={fieldError("rolesSummary")}
                onChange={(v) => updateLevel(idx, { rolesSummary: v })}
              />
              <CmsTextField
                id={`lvl-${lvl.level}-salaryLabel`}
                label="Table salary label"
                value={lvl.salaryLabel}
                publishedValue={pub?.salaryLabel}
                error={fieldError("salaryLabel")}
                onChange={(v) => updateLevel(idx, { salaryLabel: v })}
              />
              <CmsTextField
                id={`lvl-${lvl.level}-stipendLabel`}
                label="Table stipend label"
                value={lvl.stipendLabel}
                publishedValue={pub?.stipendLabel}
                error={fieldError("stipendLabel")}
                onChange={(v) => updateLevel(idx, { stipendLabel: v })}
              />
              <CmsTextField
                id={`lvl-${lvl.level}-drivesLabel`}
                label="Partner drives label"
                value={lvl.drivesLabel}
                publishedValue={pub?.drivesLabel}
                error={fieldError("drivesLabel")}
                onChange={(v) => updateLevel(idx, { drivesLabel: v })}
              />
            </div>

            <div className="border-line mt-5 border-t pt-5">
              <CmsStringListEditor
                label="Tier perks (Passport Details & Eligibility)"
                items={lvl.perks}
                publishedItems={pub?.perks}
                addLabel="Add perk"
                placeholder="Describe what this level unlocks"
                onChange={(perks) => updateLevel(idx, { perks })}
              />
            </div>
          </section>
        );
      })}
    </div>
  );
}
