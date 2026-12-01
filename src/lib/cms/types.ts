import type { ApplicationStatusValue } from "@/lib/applications/status";

export type PassMarkMode = "at_least" | "more_than";

export type CmsLevelConfig = {
  level: number;
  name: string;
  minScore: number;
  passMarkMode: PassMarkMode;
  /** Annual CTC cap in INR; null on the highest tier ("Above previous tier"). */
  salaryMaxInr: number | null;
  /** Monthly internship stipend cap in INR; null on the highest tier. */
  stipendMaxInr: number | null;
  roundMinutes: number;
  online: boolean;
  where: string;
  paySummary: string;
  rolesSummary: string;
  salaryLabel: string;
  stipendLabel: string;
  drivesLabel: string;
  perks: string[];
};

export type CmsRoundModeRules = {
  title: string;
  questions: number;
  minutes: number;
  seatsPerSlot: number;
  slots: string[];
};

export type CmsRulesConfig = {
  reattemptDays: number;
  passportValidMonths: number;
  applicationsPerPassport: number;
  areaLabels: string[];
  onlineRound: CmsRoundModeRules;
  centreRound: CmsRoundModeRules;
  bookingWindowDays: number;
  bookingLeadMinutes: number;
  linkOpensEarlyMinutes: number;
  salaryFilterStepsLpa: number[];
  freshJobsCount: number;
  landingPreviewCount: number;
};

export type CmsIconStep = {
  title: string;
  text: string;
};

export type CmsTitleDetail = {
  title: string;
  detail: string;
};

export type CmsFaqItem = {
  q: string;
  a: string;
};

export type CmsLegalSection = {
  heading: string;
  body?: string;
  points?: string[];
};

export type CmsContentConfig = {
  hero: {
    announcementEnabled: boolean;
    announcementText: string;
    announcementHref: string;
    promoPillVisible: boolean;
    promoPillText: string;
    headlinePrimary: string;
    headlineMobileAccent: string;
    headlineSecondary: string;
    trustPoints: string[];
    freshHeading: string;
    freshSeeAllLabel: string;
    freshEmptyTitle: string;
    freshEmptyBody: string;
    freshEmptyCta: string;
    browseHeading: string;
    howMobileHeading: string;
    howMobileSteps: CmsIconStep[];
    howMobileCta: string;
    verifiedCardTitle: string;
    verifiedCardBody: string;
    verifiedCardReportLabel: string;
  };
  jobs: {
    jobsPageTitle: string;
    jobsPageSubtitle: string;
    jobsEmptyFilteredTitle: string;
    jobsEmptyFilteredBody: string;
    jobsEmptyFilteredCta: string;
    savedTitle: string;
    savedEmptyTitle: string;
    savedEmptyBody: string;
    savedErrorBody: string;
    appliedTitle: string;
    appliedEmptyTitle: string;
    appliedEmptyBody: string;
    appliedSentBannerBody: string;
    detailApplyCta: string;
    detailAppliedLabel: string;
    statusHelp: Record<ApplicationStatusValue, string>;
  };
  passport: {
    sampleHeading: string;
    sampleBadge: string;
    sampleSubtitle: string;
    sampleCtaTitle: string;
    sampleCtaBody: string;
    sampleCtaButton: string;
    unissuedEmptyTitle: string;
    unissuedEmptyBody: string;
    unissuedCtaLabel: string;
    awaitingResultTitle: string;
    upcomingBookingTitle: string;
    addSkillRowLabel: string;
    levelsGuideHeading: string;
    bookingHeading: string;
    bookingFailureNote: string;
    profileAsideLockNote: string;
  };
  recruiters: {
    valueProps: CmsIconStep[];
    levelsTitle: string;
    levelsRest: string;
    passportTitle: string;
    passportRest: string;
    passportSubtitle: string;
    passportEarns: CmsIconStep[];
    hiringTitle: string;
    hiringRest: string;
    hiringBody: string;
    hiringPoints: CmsTitleDetail[];
    faqTitle: string;
    faqRest: string;
    faqSubtitle: string;
    faqs: CmsFaqItem[];
    finalCtaHeadline: string;
    finalCtaMuted: string;
    finalCtaSecondaryButton: string;
  };
  footer: {
    brandName: string;
    taglinePrefix: string;
    taglineStrong: string;
    taglineSuffix: string;
    copyrightOwner: string;
    rightNote: string;
    supportEmail: string;
  };
  legal: {
    privacyTitle: string;
    privacyUpdated: string;
    privacyNote: string;
    privacySections: CmsLegalSection[];
    termsTitle: string;
    termsUpdated: string;
    termsNote: string;
    termsSections: CmsLegalSection[];
  };
};

export type CmsConfig = {
  levels: CmsLevelConfig[];
  rules: CmsRulesConfig;
  content: CmsContentConfig;
};

export type CmsRevisionView = {
  id: string;
  version: number;
  summary: string;
  data: CmsConfig;
  publishedBy: string;
  restoredFromId: string | null;
  createdAt: string;
};

export type CmsWorkspaceView = {
  draft: CmsConfig;
  published: CmsConfig;
  publishedVersion: number | null;
  publishedBy: string | null;
  publishedAt: string | null;
  draftUpdatedBy: string | null;
  draftUpdatedAt: string | null;
  hasUnpublishedChanges: boolean;
  revisions: CmsRevisionView[];
};
