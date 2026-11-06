import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/** Only the columns a job card shows. Keeps list responses small. */
export const JOB_CARD_SELECT = {
  id: true,
  title: true,
  city: true,
  workMode: true,
  type: true,
  fresher: true,
  expMin: true,
  expMax: true,
  salaryMin: true,
  salaryMax: true,
  stipendMin: true,
  stipendMax: true,
  level: true,
  applicantsCount: true,
  replyTimeDays: true,
  publishedAt: true,
  company: {
    select: { name: true, logoColor: true, logoUrl: true, verified: true, rating: true },
  },
} satisfies Prisma.JobSelect;
