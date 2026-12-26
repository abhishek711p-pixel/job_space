import { z } from "zod";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import type { CmsConfig } from "@/lib/cms/types";

const CLEAN_TEXT = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim())
    .pipe(z.string().min(1, "Required").max(max, `Max ${max} characters`));

const OPTIONAL_TEXT = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim())
    .pipe(z.string().max(max, `Max ${max} characters`));

const SAFE_HREF = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || (v.startsWith("/") && !v.startsWith("//")) || /^https?:\/\//i.test(v),
    "Use an internal path like /jobs or an https:// URL.",
  );

const TIME_HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM 24-hour time");

const levelSchema = z.object({
  level: z.number().int().min(1).max(6),
  name: CLEAN_TEXT(40),
  minScore: z.number().int().min(1, "Min 1%").max(100, "Max 100%"),
  passMarkMode: z.enum(["at_least", "more_than"]),
  salaryMaxInr: z.number().int().positive("Salary limit must be positive").nullable(),
  stipendMaxInr: z.number().int().positive("Stipend limit must be positive").nullable(),
  roundMinutes: z.number().int().min(15, "Min 15 min").max(240, "Max 240 min"),
  online: z.boolean(),
  where: CLEAN_TEXT(60),
  paySummary: CLEAN_TEXT(120).transform((text) => text.replace(/\s*\u00b7\s*/g, " ")),
  rolesSummary: CLEAN_TEXT(100),
  salaryLabel: CLEAN_TEXT(60),
  stipendLabel: CLEAN_TEXT(60),
  drivesLabel: CLEAN_TEXT(60),
  perks: z.array(CLEAN_TEXT(140)).min(1, "Add at least one perk").max(8),
});

const roundModeSchema = z.object({
  title: CLEAN_TEXT(60),
  questions: z.number().int().min(1).max(200),
  minutes: z.number().int().min(10).max(240),
  seatsPerSlot: z.number().int().min(1).max(5000),
  slots: z.array(TIME_HHMM).min(1, "Add at least one slot").max(12),
});

const rulesSchema = z.object({
  reattemptDays: z.number().int().min(0).max(365),
  passportValidMonths: z.number().int().min(1).max(36),
  applicationsPerPassport: z.number().int().min(1).max(50),
  areaLabels: z.array(CLEAN_TEXT(40)).length(4, "Keep 4 core area labels"),
  onlineRound: roundModeSchema,
  centreRound: roundModeSchema,
  bookingWindowDays: z.number().int().min(1).max(60),
  bookingLeadMinutes: z.number().int().min(0).max(1440),
  linkOpensEarlyMinutes: z.number().int().min(0).max(120).transform(() => DEFAULT_CMS_CONFIG.rules.linkOpensEarlyMinutes),
  salaryFilterStepsLpa: z.array(z.number().int().min(1).max(200)).min(1).max(10),
  freshJobsCount: z.number().int().min(1).max(24),
  landingPreviewCount: z.number().int().min(1).max(12),
});

const iconStepSchema = z.object({
  title: CLEAN_TEXT(80),
  text: CLEAN_TEXT(260),
});

const titleDetailSchema = z.object({
  title: CLEAN_TEXT(100),
  detail: CLEAN_TEXT(320),
});

const faqSchema = z.object({
  q: CLEAN_TEXT(160),
  a: CLEAN_TEXT(800),
});

const legalSectionSchema = z
  .object({
    heading: CLEAN_TEXT(100),
    body: OPTIONAL_TEXT(2000).optional(),
    points: z.array(CLEAN_TEXT(800)).max(20).optional(),
  })
  .refine(
    (s) => Boolean(s.body?.trim()) || (s.points && s.points.length > 0),
    "Each legal section needs body text or bullet points.",
  );

const contentSchema = z.object({
  hero: z.object({
    announcementEnabled: z.boolean(),
    announcementText: OPTIONAL_TEXT(200),
    announcementHref: SAFE_HREF,
    promoPillVisible: z.boolean(),
    promoPillText: CLEAN_TEXT(100),
    headlinePrimary: CLEAN_TEXT(100),
    headlineMobileAccent: CLEAN_TEXT(80),
    headlineSecondary: CLEAN_TEXT(140),
    trustPoints: z.array(CLEAN_TEXT(80)).min(1).max(6),
    freshHeading: CLEAN_TEXT(60),
    freshSeeAllLabel: CLEAN_TEXT(30),
    freshEmptyTitle: CLEAN_TEXT(100),
    freshEmptyBody: CLEAN_TEXT(300),
    freshEmptyCta: CLEAN_TEXT(60),
    browseHeading: CLEAN_TEXT(60),
    howMobileHeading: CLEAN_TEXT(60),
    howMobileSteps: z.array(iconStepSchema).length(3),
    howMobileCta: CLEAN_TEXT(80),
    verifiedCardTitle: CLEAN_TEXT(80),
    verifiedCardBody: CLEAN_TEXT(300),
    verifiedCardReportLabel: CLEAN_TEXT(80),
  }),
  jobs: z.object({
    jobsPageTitle: CLEAN_TEXT(80),
    jobsPageSubtitle: CLEAN_TEXT(240),
    jobsEmptyFilteredTitle: CLEAN_TEXT(80),
    jobsEmptyFilteredBody: CLEAN_TEXT(240),
    jobsEmptyFilteredCta: CLEAN_TEXT(60),
    savedTitle: CLEAN_TEXT(60),
    savedEmptyTitle: CLEAN_TEXT(80),
    savedEmptyBody: CLEAN_TEXT(240),
    savedErrorBody: CLEAN_TEXT(240),
    appliedTitle: CLEAN_TEXT(60),
    appliedEmptyTitle: CLEAN_TEXT(80),
    appliedEmptyBody: CLEAN_TEXT(240),
    appliedSentBannerBody: CLEAN_TEXT(240),
    detailApplyCta: CLEAN_TEXT(40),
    detailAppliedLabel: CLEAN_TEXT(40),
    statusHelp: z.object({
      APPLIED: CLEAN_TEXT(200),
      IN_REVIEW: CLEAN_TEXT(200),
      SHORTLISTED: CLEAN_TEXT(200),
      INTERVIEW: CLEAN_TEXT(200),
      SELECTED: CLEAN_TEXT(200),
      NOT_SELECTED: CLEAN_TEXT(200),
    }),
  }),
  passport: z.object({
    sampleHeading: CLEAN_TEXT(60),
    sampleBadge: CLEAN_TEXT(30),
    sampleSubtitle: CLEAN_TEXT(280),
    sampleCtaTitle: CLEAN_TEXT(80),
    sampleCtaBody: CLEAN_TEXT(280),
    sampleCtaButton: CLEAN_TEXT(60),
    unissuedEmptyTitle: CLEAN_TEXT(100),
    unissuedEmptyBody: CLEAN_TEXT(400),
    unissuedCtaLabel: CLEAN_TEXT(60),
    awaitingResultTitle: CLEAN_TEXT(120),
    upcomingBookingTitle: CLEAN_TEXT(120),
    addSkillRowLabel: CLEAN_TEXT(80),
    levelsGuideHeading: CLEAN_TEXT(60),
    bookingHeading: CLEAN_TEXT(80),
    bookingFailureNote: CLEAN_TEXT(160),
  }),
  recruiters: z.object({
    valueProps: z.array(iconStepSchema).length(3),
    levelsTitle: CLEAN_TEXT(80),
    levelsRest: CLEAN_TEXT(120),
    passportTitle: CLEAN_TEXT(80),
    passportRest: CLEAN_TEXT(120),
    passportSubtitle: CLEAN_TEXT(280),
    passportEarns: z.array(iconStepSchema).length(3),
    hiringTitle: CLEAN_TEXT(80),
    hiringRest: CLEAN_TEXT(120),
    hiringBody: CLEAN_TEXT(400),
    hiringPoints: z.array(titleDetailSchema).min(1).max(6),
    faqTitle: CLEAN_TEXT(80),
    faqRest: CLEAN_TEXT(120),
    faqSubtitle: CLEAN_TEXT(240),
    faqs: z.array(faqSchema).min(1).max(20),
    finalCtaHeadline: CLEAN_TEXT(120),
    finalCtaMuted: CLEAN_TEXT(80),
    finalCtaSecondaryButton: CLEAN_TEXT(80),
  }),
  footer: z.object({
    brandName: CLEAN_TEXT(40),
    taglinePrefix: CLEAN_TEXT(60),
    taglineStrong: CLEAN_TEXT(60),
    taglineSuffix: CLEAN_TEXT(80),
    copyrightOwner: CLEAN_TEXT(60),
    rightNote: CLEAN_TEXT(80),
    supportEmail: z.string().trim().email("Enter a valid support email"),
  }),
  legal: z.object({
    privacyTitle: CLEAN_TEXT(80),
    privacyUpdated: CLEAN_TEXT(60),
    privacyNote: OPTIONAL_TEXT(240),
    privacySections: z.array(legalSectionSchema).min(1).max(20),
    termsTitle: CLEAN_TEXT(80),
    termsUpdated: CLEAN_TEXT(60),
    termsNote: OPTIONAL_TEXT(240),
    termsSections: z.array(legalSectionSchema).min(1).max(20),
  }),
});

export const cmsConfigSchema = z
  .object({
    levels: z.array(levelSchema).min(2, "Keep at least 2 levels").max(6, "Maximum 6 levels"),
    rules: rulesSchema,
    content: contentSchema,
  })
  .superRefine((cfg, ctx) => {
    const sorted = [...cfg.levels].sort((a, b) => a.level - b.level);
    for (let i = 0; i < sorted.length; i++) {
      const curr = sorted[i]!;
      const expected = i + 1;
      if (curr.level !== expected) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["levels", i, "level"],
          message: `Levels must be numbered sequentially 1 to ${sorted.length}.`,
        });
      }
      const isLast = i === sorted.length - 1;
      if (isLast) {
        if (curr.salaryMaxInr !== null || curr.stipendMaxInr !== null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["levels", i],
            message: `Top Level ${curr.level} covers everything above the previous tier, so its salary and stipend caps stay open (blank).`,
          });
        }
      } else {
        if (curr.salaryMaxInr === null || curr.stipendMaxInr === null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["levels", i],
            message: `Level ${curr.level} needs upper salary and stipend thresholds.`,
          });
        }
        const next = sorted[i + 1]!;
        if (
          curr.salaryMaxInr !== null &&
          next.salaryMaxInr !== null &&
          curr.salaryMaxInr >= next.salaryMaxInr
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["levels", i + 1, "salaryMaxInr"],
            message: `Level ${next.level} salary threshold must be greater than Level ${curr.level}.`,
          });
        }
        if (
          curr.stipendMaxInr !== null &&
          next.stipendMaxInr !== null &&
          curr.stipendMaxInr >= next.stipendMaxInr
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["levels", i + 1, "stipendMaxInr"],
            message: `Level ${next.level} stipend threshold must be greater than Level ${curr.level}.`,
          });
        }
      }
      if (i > 0 && curr.minScore < sorted[i - 1]!.minScore) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["levels", i, "minScore"],
          message: `Level ${curr.level} pass mark (${curr.minScore}%) cannot be lower than Level ${sorted[i - 1]!.level} (${sorted[i - 1]!.minScore}%).`,
        });
      }
    }

    if (cfg.content.hero.announcementEnabled && !cfg.content.hero.announcementText.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["content", "hero", "announcementText"],
        message: "Enter announcement text when the banner is enabled.",
      });
    }
  });

export type CmsValidationResult =
  | { ok: true; data: CmsConfig }
  | { ok: false; message: string; issues: { path: string; message: string }[] };

export function validateCmsConfig(raw: unknown): CmsValidationResult {
  const parsed = cmsConfigSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    return {
      ok: false,
      message: issues[0]?.message ?? "Fix the highlighted CMS settings.",
      issues,
    };
  }
  const normalized: CmsConfig = {
    ...parsed.data,
    levels: [...parsed.data.levels].sort((a, b) => a.level - b.level),
    rules: {
      ...parsed.data.rules,
      onlineRound: {
        ...parsed.data.rules.onlineRound,
        slots: [...new Set(parsed.data.rules.onlineRound.slots)].sort(),
      },
      centreRound: {
        ...parsed.data.rules.centreRound,
        slots: [...new Set(parsed.data.rules.centreRound.slots)].sort(),
      },
      salaryFilterStepsLpa: [...new Set(parsed.data.rules.salaryFilterStepsLpa)].sort(
        (a, b) => a - b,
      ),
    },
  };
  return { ok: true, data: normalized };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Merge stored JSON safely with defaults so schema additions never break older revisions. */
export function mergeWithDefaultCms(raw: unknown): CmsConfig {
  if (!isPlainObject(raw)) return DEFAULT_CMS_CONFIG;

  const candidate: CmsConfig = {
    levels: Array.isArray(raw.levels)
      ? (raw.levels as CmsConfig["levels"])
      : DEFAULT_CMS_CONFIG.levels,
    rules: isPlainObject(raw.rules)
      ? {
          ...DEFAULT_CMS_CONFIG.rules,
          ...(raw.rules as Partial<CmsConfig["rules"]>),
          onlineRound: isPlainObject(raw.rules.onlineRound)
            ? {
                ...DEFAULT_CMS_CONFIG.rules.onlineRound,
                ...(raw.rules.onlineRound as Partial<CmsConfig["rules"]["onlineRound"]>),
              }
            : DEFAULT_CMS_CONFIG.rules.onlineRound,
          centreRound: isPlainObject(raw.rules.centreRound)
            ? {
                ...DEFAULT_CMS_CONFIG.rules.centreRound,
                ...(raw.rules.centreRound as Partial<CmsConfig["rules"]["centreRound"]>),
              }
            : DEFAULT_CMS_CONFIG.rules.centreRound,
        }
      : DEFAULT_CMS_CONFIG.rules,
    content: isPlainObject(raw.content)
      ? {
          hero: {
            ...DEFAULT_CMS_CONFIG.content.hero,
            ...(isPlainObject(raw.content.hero)
              ? (raw.content.hero as Partial<CmsConfig["content"]["hero"]>)
              : {}),
          },
          jobs: {
            ...DEFAULT_CMS_CONFIG.content.jobs,
            ...(isPlainObject(raw.content.jobs)
              ? (raw.content.jobs as Partial<CmsConfig["content"]["jobs"]>)
              : {}),
            statusHelp: {
              ...DEFAULT_CMS_CONFIG.content.jobs.statusHelp,
              ...(isPlainObject(raw.content.jobs) && isPlainObject(raw.content.jobs.statusHelp)
                ? (raw.content.jobs.statusHelp as Partial<
                    CmsConfig["content"]["jobs"]["statusHelp"]
                  >)
                : {}),
            },
          },
          passport: {
            ...DEFAULT_CMS_CONFIG.content.passport,
            ...(isPlainObject(raw.content.passport)
              ? (raw.content.passport as Partial<CmsConfig["content"]["passport"]>)
              : {}),
          },
          recruiters: {
            ...DEFAULT_CMS_CONFIG.content.recruiters,
            ...(isPlainObject(raw.content.recruiters)
              ? (raw.content.recruiters as Partial<CmsConfig["content"]["recruiters"]>)
              : {}),
          },
          footer: {
            ...DEFAULT_CMS_CONFIG.content.footer,
            ...(isPlainObject(raw.content.footer)
              ? (raw.content.footer as Partial<CmsConfig["content"]["footer"]>)
              : {}),
          },
          legal: {
            ...DEFAULT_CMS_CONFIG.content.legal,
            ...(isPlainObject(raw.content.legal)
              ? (raw.content.legal as Partial<CmsConfig["content"]["legal"]>)
              : {}),
          },
        }
      : DEFAULT_CMS_CONFIG.content,
  };

  const validated = validateCmsConfig(candidate);
  return validated.ok ? validated.data : DEFAULT_CMS_CONFIG;
}
