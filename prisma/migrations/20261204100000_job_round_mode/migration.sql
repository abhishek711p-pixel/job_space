-- Give job posters explicit control over whether a job's qualification round is online, at a PW centre, or both.
CREATE TYPE "JobRoundMode" AS ENUM ('ONLINE', 'CENTRE', 'BOTH');

ALTER TABLE "Job" ADD COLUMN "roundMode" "JobRoundMode" NOT NULL DEFAULT 'BOTH';

-- Backfill existing jobs so their effective booking behavior stays unchanged.
UPDATE "Job" j
SET "roundMode" = CASE
  WHEN j."level" >= 3 THEN 'CENTRE'::"JobRoundMode"
  WHEN EXISTS (SELECT 1 FROM "JobCentre" jc WHERE jc."jobId" = j."id") THEN 'BOTH'::"JobRoundMode"
  ELSE 'ONLINE'::"JobRoundMode"
END;
