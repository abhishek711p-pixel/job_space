import {
  BriefcaseBusiness,
  Building2,
  History,
  Home,
  IdCard,
  Layers,
  Scale,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type CmsCategoryId =
  "levels" | "rules" | "hero" | "jobs" | "passport" | "recruiters" | "footer" | "history";

export type CmsSectionMeta = {
  id: CmsCategoryId;
  label: string;
  icon: LucideIcon;
  description: string;
  whereUsed: string[];
  keywords: string[];
};

export const CMS_CATEGORIES: CmsSectionMeta[] = [
  {
    id: "levels",
    label: "Levels & Thresholds",
    icon: Layers,
    description:
      "Add, edit, or remove qualification levels, pass-mark percentages, salary/stipend pay cutoffs, round duration, mode (Online vs PW centre), and tier perks.",
    whereUsed: [
      "Job pay classification (Admin job form & backend)",
      "Round pass/fail grading & passport awards",
      "Jobs cards, /jobs/[id] detail & salary slider",
      "/recruiters LevelsTable, /passport LevelsGuide, /qualify/book",
    ],
    keywords: [
      "level",
      "threshold",
      "pass mark",
      "40%",
      "60%",
      "61%",
      "salary",
      "lpa",
      "stipend",
      "perks",
      "online",
      "centre",
    ],
  },
  {
    id: "rules",
    label: "Rules & Round Limits",
    icon: Settings,
    description:
      "Control reattempt cooldown days, passport validity months, applications per passport, core assessment area names, round timings, slot capacities, and list limits.",
    whereUsed: [
      "Cooldown enforcement (/qualify/book, actions.ts)",
      "Passport expiry & slot allocation",
      "Admin score entry & cron scoring",
      "/jobs salary filter steps & Home job count",
    ],
    keywords: [
      "reattempt",
      "cooldown",
      "14 days",
      "validity",
      "3 months",
      "applications",
      "slots",
      "questions",
      "minutes",
      "area",
      "seats",
      "salary filter",
    ],
  },
  {
    id: "hero",
    label: "Home & Banners",
    icon: Home,
    description:
      "Manage the optional site announcement banner, top promo pill, hero headlines, trust points, Fresh for you section, mobile walkthrough steps, and verified employer card.",
    whereUsed: ["/ (Home page)", "/recruiters (Hero banner)", "Empty job state"],
    keywords: [
      "hero",
      "banner",
      "announcement",
      "pill",
      "headline",
      "trust",
      "fresh",
      "verified",
      "how it works",
      "browse",
    ],
  },
  {
    id: "jobs",
    label: "Jobs & Applications",
    icon: BriefcaseBusiness,
    description:
      "Edit headings, empty states, Apply/Applied CTA text, and candidate-facing explanations for every application status stage.",
    whereUsed: ["/jobs", "/jobs/[id]", "/saved", "/applications", "Admin applications status help"],
    keywords: [
      "jobs",
      "saved",
      "applied",
      "applications",
      "apply",
      "shortlisted",
      "interview",
      "empty",
      "filter",
    ],
  },
  {
    id: "passport",
    label: "Passport & Booking",
    icon: IdCard,
    description:
      "Edit Sample Passport copy, unissued passport empty state, booking page headings, level guide title, and profile privacy notice.",
    whereUsed: ["/passport", "/passport/sample", "/qualify/book", "Apply flow sidebar"],
    keywords: ["passport", "sample", "book", "booking", "qualify", "skill", "results", "privacy"],
  },
  {
    id: "recruiters",
    label: "Showcase, Recruiters & FAQ",
    icon: Building2,
    description:
      "Edit Value Props, Passport Showcase steps, Hiring section highlights, Recruiter cards, Final CTA banner, and add/edit/remove FAQs.",
    whereUsed: ["/ (Desktop landing sections)", "/recruiters", "/#how", "/#passport"],
    keywords: [
      "faq",
      "questions",
      "recruiters",
      "hiring",
      "showcase",
      "value props",
      "earn",
      "final cta",
    ],
  },
  {
    id: "footer",
    label: "Footer & Legal",
    icon: Scale,
    description:
      "Edit footer brand tagline, support email, copyright notice, and the full Privacy Policy and Terms of Service sections.",
    whereUsed: ["Footer (all public pages)", "/privacy", "/terms"],
    keywords: ["footer", "brand", "copyright", "email", "support", "privacy", "terms", "legal"],
  },
  {
    id: "history",
    label: "Version History",
    icon: History,
    description:
      "Review all published CMS revisions, inspect who published each change and when, load a revision into Draft, or restore any prior version live.",
    whereUsed: ["Audit log & rollback across entire website"],
    keywords: ["version", "history", "restore", "rollback", "audit", "draft", "publish"],
  },
];

export const DEFAULT_CMS_SECTION: CmsCategoryId = CMS_CATEGORIES[0]!.id;

export function resolveCmsSection(value: string | null | undefined): CmsCategoryId {
  if (!value) return DEFAULT_CMS_SECTION;
  const match = CMS_CATEGORIES.find((cat) => cat.id === value);
  return match ? match.id : DEFAULT_CMS_SECTION;
}
