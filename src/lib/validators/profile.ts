import { z } from "zod";
import "@/lib/validators/messages";
import { WORK_MODES } from "@/lib/constants";

export const NOTICE_PERIODS = ["IMMEDIATE", "DAYS_15", "DAYS_30", "DAYS_60", "DAYS_90"] as const;
export type NoticePeriodValue = (typeof NOTICE_PERIODS)[number];

export const NOTICE_LABELS: Record<NoticePeriodValue, string> = {
  IMMEDIATE: "Immediate",
  DAYS_15: "15 days",
  DAYS_30: "30 days",
  DAYS_60: "60 days",
  DAYS_90: "90 days",
};

const MONTH = /^(19|20)\d{2}-(0[1-9]|1[0-2])$/;

// A role keeps whatever the resume or the person gave: a title or a company is enough,
// and dates are optional. Only an end before the start is refused.
export const experienceSchema = z
  .object({
    title: z.string().trim().max(80),
    company: z.string().trim().max(80),
    start: z.string().refine((v) => v === "" || MONTH.test(v), "Pick a start month"),
    end: z.string().refine((v) => v === "" || MONTH.test(v), "Pick an end month"),
    current: z.boolean(),
    summary: z.string().trim().max(400, "Keep it under 400 characters"),
  })
  .refine((e) => e.title !== "" || e.company !== "", {
    path: ["title"],
    message: "Add the role title or the company",
  })
  .refine((e) => e.current || !e.start || !e.end || e.end >= e.start, {
    path: ["end"],
    message: "End can't be before start",
  });

export type ExperienceEntry = z.infer<typeof experienceSchema>;

const year = z.number().int().min(1970).max(2040).nullable();

// Education keeps whatever was found: a degree or a college is enough.
export const educationSchema = z
  .object({
    degree: z.string().trim().max(120),
    institution: z.string().trim().max(120),
    startYear: year,
    endYear: year,
    grade: z.string().trim().max(20),
  })
  .refine((e) => e.degree !== "" || e.institution !== "", {
    path: ["degree"],
    message: "Add the degree or the college",
  });

export type EducationEntry = z.infer<typeof educationSchema>;

const lpa = (message: string) =>
  z.number({ error: message }).min(0.5, "Enter at least 0.5 LPA").max(200, "Enter 200 LPA or less");

/** How many target roles a learner can pick. */
export const MAX_TARGET_ROLES = 5;

export const profileFormSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  city: z.string().trim().min(2, "Add your current city").max(60),
  targetRoles: z
    .array(z.string().trim().min(1).max(80))
    .max(MAX_TARGET_ROLES, `Up to ${MAX_TARGET_ROLES} roles`),
  experiences: z.array(experienceSchema).max(10, "Up to 10 roles"),
  education: z.array(educationSchema).max(6, "Up to 6 entries"),
  skills: z
    .array(z.string().trim().min(1).max(40))
    .min(1, "Add at least one skill")
    .max(30, "Up to 30 skills"),
  totalExpYears: z.number().int().min(0).max(40).nullable(),
  expectedCtcLpa: lpa("Add your expected CTC").nullable(),
  currentCtcLpa: lpa("Enter a number").nullable(),
  noticePeriod: z.enum(NOTICE_PERIODS, { error: "Choose your notice period" }).nullable(),
  workModes: z.array(z.enum(WORK_MODES)).max(3),
  portfolioUrl: z
    .string()
    .trim()
    .max(200)
    .refine(
      (v) => v === "" || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v),
      "Enter a full link, starting with https://",
    ),
  githubUrl: z
    .string()
    .trim()
    .max(200)
    .refine(
      (v) => v === "" || /^https?:\/\/(?:www\.)?github\.com\/[^\s/]+(?:\/[^\s]*)?$/i.test(v),
      "Enter a GitHub profile link, starting with https://github.com/",
    ),
  linkedinUrl: z
    .string()
    .trim()
    .max(200)
    .refine(
      (v) => v === "" || /^https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/(?:in|pub)\/[^\s]+$/i.test(v),
      "Enter a LinkedIn profile link, starting with https://www.linkedin.com/in/",
    ),
});

export type ProfileForm = z.infer<typeof profileFormSchema>;

export type ProfileDraft = ProfileForm;

export function lpaToRupees(value: number): number {
  return Math.round(value * 100000);
}

export function rupeesToLpa(value: number | null | undefined): number | null {
  return value == null ? null : Math.round(value / 1000) / 100;
}

export function readExperiences(value: unknown): ExperienceEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === "string" ? v : "");
    return [
      {
        title: str(r.title),
        company: str(r.company),
        start: str(r.start),
        end: str(r.end),
        current: r.current === true,
        summary: str(r.summary),
      },
    ];
  });
}

export function readEducation(value: unknown): EducationEntry[] {
  if (!Array.isArray(value)) return [];
  return value.map((raw) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === "string" ? v : "");
    const num = (v: unknown) => (typeof v === "number" && Number.isInteger(v) ? v : null);
    return {
      degree: str(r.degree),
      institution: str(r.institution),
      startYear: num(r.startYear),
      endYear: num(r.endYear),
      grade: str(r.grade),
    };
  });
}
