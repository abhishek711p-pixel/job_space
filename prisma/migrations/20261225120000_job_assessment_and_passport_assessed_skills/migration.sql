ALTER TABLE "Job" ADD COLUMN "lineupxAssessmentId" TEXT;
ALTER TABLE "Passport" ADD COLUMN "assessedSkills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
