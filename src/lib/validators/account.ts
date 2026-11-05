import { z } from "zod";

export const CAREER_STAGES = ["STUDENT", "WORKING", "BETWEEN_JOBS"] as const;
export type CareerStageValue = (typeof CAREER_STAGES)[number];

export const CAREER_STAGE_LABELS: Record<CareerStageValue, { title: string; detail: string }> = {
  STUDENT: { title: "Student", detail: "Graduating or recently graduated" },
  WORKING: { title: "Working", detail: "In a job right now" },
  BETWEEN_JOBS: { title: "Between jobs", detail: "On a break or looking" },
};

export const accountDetailsSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80, "Keep it under 80 characters"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address"))
    .refine((v) => v.length <= 120, "Keep it under 120 characters"),
  careerStage: z.enum(CAREER_STAGES, { error: "Choose where you are right now" }),
  whatsappOptIn: z.boolean(),
});

export type AccountDetails = z.infer<typeof accountDetailsSchema>;
