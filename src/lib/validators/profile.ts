import { z } from "zod";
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

export const experienceSchema = z
  .object({
    title: z.string().trim().min(2, "Add the role title").max(80),
    company: z.string().trim().min(1, "Add the company").max(80),
    start: z.string().regex(MONTH, "Pick a start month"),
    end: z.string().refine((v) => v === "" || MONTH.test(v), "Pick an end month"),
    current: z.boolean(),
    summary: z.string().trim().max(400, "Keep it under 400 characters"),
  })
  .refine((e) => e.current || e.end !== "", { path: ["end"], message: "Pick an end month" })
  .refine((e) => e.current || e.end >= e.start, {
    path: ["end"],
    message: "End can't be before start",
  });

export type ExperienceEntry = z.infer<typeof experienceSchema>;

const year = z.number().int().min(1970).max(2040).nullable();

export const educationSchema = z.object({
  degree: z.string().trim().min(2, "Add the degree").max(120),
  institution: z.string().trim().min(2, "Add the college or school").max(120),
  startYear: year,
  endYear: year,
  grade: z.string().trim().max(20),
});

export type EducationEntry = z.infer<typeof educationSchema>;

const lpa = (message: string) =>
  z.number({ error: message }).min(0.5, "Enter at least 0.5 LPA").max(200, "Enter 200 LPA or less");

/** Everything the profile form saves. CTC is typed in LPA and stored in rupees. */
export const profileFormSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  city: z.string().trim().min(2, "Add your current city").max(60),
  experiences: z.array(experienceSchema).max(10, "Up to 10 roles"),
  education: z.array(educationSchema).max(6, "Up to 6 entries"),
  skills: z
    .array(z.string().trim().min(1).max(40))
    .min(1, "Add at least one skill")
    .max(30, "Up to 30 skills"),
  targetRole: z.string().trim().max(80),
  totalExpYears: z.number().int().min(0).max(40).nullable(),
  expectedCtcLpa: lpa("Add your expected CTC"),
  currentCtcLpa: lpa("Enter a number").nullable(),
  noticePeriod: z.enum(NOTICE_PERIODS, { error: "Choose your notice period" }),
  workModes: z.array(z.enum(WORK_MODES)).max(3),
  portfolioUrl: z
    .string()
    .trim()
    .max(200)
    .refine(
      (v) => v === "" || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v),
      "Enter a full link, starting with https://",
    ),
});

export type ProfileForm = z.infer<typeof profileFormSchema>;

/** The form before validation: numbers may be blank. */
export type ProfileDraft = Omit<ProfileForm, "expectedCtcLpa" | "noticePeriod"> & {
  expectedCtcLpa: number | null;
  noticePeriod: NoticePeriodValue | null;
};

export function lpaToRupees(value: number): number {
  return Math.round(value * 100000);
}

export function rupeesToLpa(value: number | null | undefined): number | null {
  return value == null ? null : Math.round(value / 1000) / 100;
}

/** Strips anything unexpected from stored JSON. */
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
