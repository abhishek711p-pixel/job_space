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

const companySchema = z.object({
  name: z.string().trim().min(2).max(120),
  logoColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  verified: z.boolean().optional(),
  rating: z.number().min(0).max(5).optional(),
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
  level: z.number().int().min(1).max(3).optional(),
  /** Number of people to hire. */
  openings: z.number().int().min(1).max(100_000).nullish(),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  audience: z.enum(["PUBLIC", "INTERNAL"]).optional(),
  applicationMode: z.enum(["IN_PORTAL", "EXTERNAL"]).optional(),
  externalUrl: z.url().nullish(),
  deadline: z.coerce.date().nullish(),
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
  if (d.applicationMode === "EXTERNAL" && !d.externalUrl) {
    ctx.addIssue({
      code: "custom",
      message: "externalUrl is required when applicationMode is EXTERNAL",
      path: ["externalUrl"],
    });
  }
}

export const createJobSchema = jobBase.superRefine(checkRanges);

export const updateJobSchema = jobBase
  .partial()
  .extend({ status: z.enum(["PUBLISHED", "CLOSED"]).optional() })
  .superRefine(checkRanges);

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
