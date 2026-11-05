import { z } from "zod";
import { EXPERIENCE_BANDS, JOB_TYPES, WORK_MODES } from "@/lib/constants";

export const jobQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  location: z.string().trim().max(60).optional(),
  experience: z.enum(EXPERIENCE_BANDS).optional(),
  type: z.enum(JOB_TYPES).optional(),
  workMode: z.enum(WORK_MODES).optional(),
  category: z.string().trim().max(60).optional(),
  sort: z.enum(["recent", "oldest", "salary_asc", "salary_desc"]).default("recent"),
  page: z.coerce.number().int().min(1).default(1),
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

const jobBase = z.object({
  title: z.string().trim().min(2).max(120),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().max(10000).optional(),
  company: companySchema,
  categorySlug: z.string().trim().min(1).max(60),
  city: z.string().trim().min(2).max(60),
  workMode: z.enum(WORK_MODES),
  type: z.enum(JOB_TYPES),
  fresher: z.boolean().optional(),
  expMin: z.number().int().min(0).max(40).optional(),
  expMax: z.number().int().min(0).max(40).optional(),
  salaryMin: z.number().positive().optional(),
  salaryMax: z.number().positive().optional(),
  stipendMin: z.number().int().positive().optional(),
  stipendMax: z.number().int().positive().optional(),
  level: z.number().int().min(1).max(3).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  audience: z.enum(["PUBLIC", "INTERNAL"]).optional(),
  applicationMode: z.enum(["IN_PORTAL", "EXTERNAL"]).optional(),
  externalUrl: z.url().optional(),
  deadline: z.coerce.date().optional(),
});

export const createJobSchema = jobBase.superRefine((d, ctx) => {
  if (d.expMin !== undefined && d.expMax !== undefined && d.expMax < d.expMin) {
    ctx.addIssue({ code: "custom", message: "expMax must be at least expMin", path: ["expMax"] });
  }
  if (d.applicationMode === "EXTERNAL" && !d.externalUrl) {
    ctx.addIssue({
      code: "custom",
      message: "externalUrl is required when applicationMode is EXTERNAL",
      path: ["externalUrl"],
    });
  }
});

export const updateJobSchema = jobBase.partial().extend({
  status: z.enum(["PUBLISHED", "CLOSED"]).optional(),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;