import { z } from "zod";
import { EXPERIENCE_BANDS, JOB_SORTS, JOB_TYPES, WORK_MODES } from "@/lib/constants";
import { decodeCursor, MAX_PAGE } from "@/lib/pagination";

export const jobQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  location: z.string().trim().max(60).optional(),
  experience: z.enum(EXPERIENCE_BANDS).optional(),
  type: z.enum(JOB_TYPES).optional(),
  workMode: z.enum(WORK_MODES).optional(),
  category: z.string().trim().max(60).optional(),
  /** Minimum annual CTC in INR, for "₹8 LPA+". */
  minSalary: z.coerce.number().int().min(0).max(100_000_000).optional(),
  /** Defaults to "relevance" when searching, otherwise "recent". */
  sort: z.enum(JOB_SORTS).optional(),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
  /** Keyset cursor from a previous response. Only used with the newest/oldest sorts. */
  cursor: z
    .string()
    .max(300)
    .transform((value, ctx) => {
      const cursor = decodeCursor(value);
      if (!cursor) {
        ctx.addIssue({ code: "custom", message: "Invalid cursor" });
        return z.NEVER;
      }
      return cursor;
    })
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type JobQuery = z.infer<typeof jobQuerySchema>;

const text = (max: number) => z.string().trim().max(max).nullish();
/** A list of short lines, for example responsibilities. Blank lines are removed before this. */
const lines = z.array(z.string().trim().min(1).max(200)).max(20).optional();

const companySchema = z.object({
  name: z.string().trim().min(2).max(120),
  logoColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  verified: z.boolean().optional(),
  rating: z.number().min(0).max(5).optional(),
  description: text(600),
  foundedYear: z.number().int().min(1800).max(2100).nullish(),
  teamSize: text(40),
  stage: text(40),
  website: text(120),
});

const benefitSchema = z.object({
  title: z.string().trim().min(1).max(60),
  detail: z.string().trim().max(120).optional(),
});

// Salary is annual CTC in INR (800000 = ₹8 LPA). Stipend is monthly INR.
const annualSalary = z.number().int().min(10_000).max(100_000_000);
const monthlyStipend = z.number().int().min(1_000).max(1_000_000);

const jobBase = z.object({
  title: z.string().trim().min(2).max(120),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().max(10000).nullish(),
  company: companySchema,
  categorySlug: z.string().trim().min(1).max(60),
  city: z.string().trim().min(2).max(60),
  workMode: z.enum(WORK_MODES),
  type: z.enum(JOB_TYPES),
  fresher: z.boolean().optional(),
  expMin: z.number().int().min(0).max(40).optional(),
  expMax: z.number().int().min(0).max(40).optional(),
  salaryMin: annualSalary.nullish(),
  salaryMax: annualSalary.nullish(),
  stipendMin: monthlyStipend.nullish(),
  stipendMax: monthlyStipend.nullish(),
  /** Pre-placement offer, annual CTC. Internships only. */
  ppoCtcMin: annualSalary.nullish(),
  ppoCtcMax: annualSalary.nullish(),
  /** Number of people to hire. */
  openings: z.number().int().min(1).max(100_000).nullish(),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  audience: z.enum(["PUBLIC", "INTERNAL"]).optional(),
  applicationMode: z.enum(["IN_PORTAL", "EXTERNAL"]).optional(),
  externalUrl: z.url().nullish(),
  deadline: z.coerce.date().nullish(),

  // Job page details
  fixedPayMin: annualSalary.nullish(),
  fixedPayMax: annualSalary.nullish(),
  variablePay: text(60),
  joiningTimeline: text(60),
  officeDaysPerWeek: z.number().int().min(1).max(7).nullish(),
  teamDescription: text(300),
  reportsTo: text(80),
  responsibilities: lines,
  mustHaves: lines,
  goodToHaves: lines,
  tools: lines,
  education: text(600),
  benefits: z.array(benefitSchema).max(12).nullish(),
  workDetails: text(2000),
  qualificationChecks: lines,
  hiringProcess: lines,
  roleDetails: text(2000),
  postedByName: text(80),
  postedByRole: text(80),
  replyTimeDays: z.number().int().min(1).max(60).nullish(),
  /** PW centres for the offline round. Required (at least one) for Level 3 jobs. */
  centreIds: z.array(z.string().min(1).max(40)).max(1000).optional(),
});

type JobBase = z.infer<typeof jobBase>;

function checkRanges(d: Partial<JobBase>, ctx: z.RefinementCtx) {
  if (d.expMin != null && d.expMax != null && d.expMax < d.expMin) {
    ctx.addIssue({ code: "custom", message: "expMax must be at least expMin", path: ["expMax"] });
  }
  if (d.salaryMin != null && d.salaryMax != null && d.salaryMax < d.salaryMin) {
    ctx.addIssue({
      code: "custom",
      message: "salaryMax must be at least salaryMin",
      path: ["salaryMax"],
    });
  }
  if (d.stipendMin != null && d.stipendMax != null && d.stipendMax < d.stipendMin) {
    ctx.addIssue({
      code: "custom",
      message: "stipendMax must be at least stipendMin",
      path: ["stipendMax"],
    });
  }
  if (d.ppoCtcMin != null && d.ppoCtcMax != null && d.ppoCtcMax < d.ppoCtcMin) {
    ctx.addIssue({
      code: "custom",
      message: "ppoCtcMax must be at least ppoCtcMin",
      path: ["ppoCtcMax"],
    });
  }
  if (
    d.type !== undefined &&
    d.type !== "INTERNSHIP" &&
    (d.ppoCtcMin != null || d.ppoCtcMax != null)
  ) {
    ctx.addIssue({ code: "custom", message: "A PPO is only for internships", path: ["ppoCtcMax"] });
  }
  if (d.fixedPayMin != null && d.fixedPayMax != null && d.fixedPayMax < d.fixedPayMin) {
    ctx.addIssue({
      code: "custom",
      message: "fixedPayMax must be at least fixedPayMin",
      path: ["fixedPayMax"],
    });
  }
  if (d.applicationMode === "EXTERNAL" && !d.externalUrl) {
    ctx.addIssue({
      code: "custom",
      message: "externalUrl is required when applicationMode is EXTERNAL",
      path: ["externalUrl"],
    });
  }
}

/** The level is set from the pay, so a new job must say what it pays. */
function checkPayGiven(d: JobBase, ctx: z.RefinementCtx) {
  if (d.type === "INTERNSHIP") {
    if (d.stipendMin == null && d.stipendMax == null) {
      ctx.addIssue({
        code: "custom",
        message: "Give the stipend. The job's level is set from it.",
        path: ["stipendMax"],
      });
    }
  } else if (d.salaryMin == null && d.salaryMax == null) {
    ctx.addIssue({
      code: "custom",
      message: "Give the salary. The job's level is set from it.",
      path: ["salaryMax"],
    });
  }
}

export const createJobSchema = jobBase.superRefine((d, ctx) => {
  checkRanges(d, ctx);
  checkPayGiven(d, ctx);
});

export const updateJobSchema = jobBase
  .partial()
  .extend({ status: z.enum(["PUBLISHED", "CLOSED"]).optional() })
  .superRefine(checkRanges);

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
