-- Every application now goes into review as soon as it is sent. Move the ones still at
-- Applied to In review, and record that step one second after each was sent.

INSERT INTO "ApplicationStatusEvent" ("id", "applicationId", "status", "note", "createdAt")
SELECT 'rv' || md5('in-review:' || a."id"), a."id", 'IN_REVIEW', NULL,
       a."createdAt" + INTERVAL '1 second'
FROM "Application" a
WHERE a."status" = 'APPLIED';

UPDATE "Application"
SET "status" = 'IN_REVIEW',
    "statusAt" = "createdAt" + INTERVAL '1 second'
WHERE "status" = 'APPLIED';
