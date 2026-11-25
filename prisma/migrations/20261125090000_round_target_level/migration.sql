-- Each qualification round is for one level, set by the job (or picked when there is no job).
ALTER TABLE "QualificationBooking" ADD COLUMN "targetLevel" INTEGER NOT NULL DEFAULT 1;

-- Existing rounds: the job's level when there is one, otherwise the highest level the format allowed.
UPDATE "QualificationBooking" b
SET "targetLevel" = COALESCE(
  (SELECT j."level" FROM "Job" j WHERE j."id" = b."jobId"),
  CASE WHEN b."mode" = 'CENTRE' THEN 3 ELSE 2 END
);

-- Admin learner lists filter valid passports by level.
CREATE INDEX "Passport_level_validTo_idx" ON "Passport"("level", "validTo");
