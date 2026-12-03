-- Learners can now pick up to 5 target roles. "targetRole" stays and holds the first one,
-- so anything still reading it keeps working.
ALTER TABLE "LearnerProfile" ADD COLUMN "targetRoles" TEXT[] DEFAULT ARRAY[]::TEXT[];

UPDATE "LearnerProfile"
SET "targetRoles" = ARRAY[btrim("targetRole")]
WHERE "targetRole" IS NOT NULL AND btrim("targetRole") <> '';
