-- Internship pre-placement offer, annual CTC in INR.
ALTER TABLE "Job" ADD COLUMN "ppoCtcMin" INTEGER;
ALTER TABLE "Job" ADD COLUMN "ppoCtcMax" INTEGER;

-- The level now comes from the pay (src/lib/jobs/level.ts). Same rule here for the
-- jobs that exist. A job with no pay keeps its level until it is next edited.
UPDATE "Job" SET "level" = CASE
  WHEN "type" = 'INTERNSHIP' THEN CASE
    WHEN COALESCE("stipendMax", "stipendMin") IS NULL THEN "level"
    WHEN COALESCE("stipendMax", "stipendMin") <= 10000 THEN 1
    WHEN COALESCE("stipendMax", "stipendMin") <= 20000 THEN 2
    ELSE 3
  END
  ELSE CASE
    WHEN COALESCE("salaryMax", "salaryMin") IS NULL THEN "level"
    WHEN COALESCE("salaryMax", "salaryMin") <= 350000 THEN 1
    WHEN COALESCE("salaryMax", "salaryMin") <= 600000 THEN 2
    ELSE 3
  END
END;

-- Signing up now needs a resume, skills and an experience answer (a role, or Fresher).
-- Profiles saved before that without them count as unfinished, so those people see the
-- profile step again on their next visit. Applications already sent are not touched.
UPDATE "LearnerProfile" SET "completedAt" = NULL
WHERE "completedAt" IS NOT NULL
  AND (
    "resumeFileId" IS NULL
    OR cardinality("skills") = 0
    OR ("totalExpYears" IS NULL AND jsonb_array_length(COALESCE("experiences", '[]'::jsonb)) = 0)
  );
