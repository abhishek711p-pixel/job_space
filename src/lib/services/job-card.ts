import "server-only";
import { Prisma } from "@/generated/prisma/client";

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
    select: { name: true, logoColor: true, logoUrl: true, verified: true },
  },
} satisfies Prisma.JobSelect;

// Use the same field whitelist for SQL feeds and Prisma queries. Only schema
// identifiers from the fixed select above are used here, never request values.
const { company, ...jobFields } = JOB_CARD_SELECT;
const columns = Object.keys(jobFields).map((key) => Prisma.raw(`j."${key}"`));
const companyFields = Object.keys(company.select).map(
  (key) => Prisma.sql`${key}::text, ${Prisma.raw(`c."${key}"`)}`,
);

export const jobCardProjection = Prisma.sql`
  ${Prisma.join(columns)}, json_build_object(${Prisma.join(companyFields)}) AS company
`;
export type JobCardRow = Prisma.JobGetPayload<{ select: typeof JOB_CARD_SELECT }>;
