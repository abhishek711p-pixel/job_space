import "server-only";
import type { Prisma } from "@/generated/prisma/client";

export const JOB_CARD_SELECT = {
  id: true,
  slug: true,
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
  roundMode: true,
  applicantsCount: true,
  replyTimeDays: true,
  publishedAt: true,
  company: {
    select: { name: true, logoColor: true, logoUrl: true, verified: true, rating: true },
  },
} satisfies Prisma.JobSelect;
