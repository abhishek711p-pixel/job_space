-- Every status an application moves through, with when it happened, so the learner's
-- job page can show the journey (Applied, In review, Shortlisted, Interview, Selected
-- or Not selected) with a date on each step.

-- CreateTable
CREATE TABLE "ApplicationStatusEvent" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationStatusEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ApplicationStatusEvent_applicationId_createdAt_idx" ON "ApplicationStatusEvent"("applicationId", "createdAt");

-- AddForeignKey
ALTER TABLE "ApplicationStatusEvent" ADD CONSTRAINT "ApplicationStatusEvent_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: every existing application was sent on its creation date...
INSERT INTO "ApplicationStatusEvent" ("id", "applicationId", "status", "note", "createdAt")
SELECT 'bf' || md5('applied:' || a."id"), a."id", 'APPLIED', NULL, a."createdAt"
FROM "Application" a;

-- ...and one that has moved on reached its current status when it was last set.
-- Steps in between were never recorded, so they show without a date.
INSERT INTO "ApplicationStatusEvent" ("id", "applicationId", "status", "note", "createdAt")
SELECT 'bf' || md5('current:' || a."id"), a."id", a."status", a."statusNote",
       COALESCE(a."statusAt", a."updatedAt")
FROM "Application" a
WHERE a."status" <> 'APPLIED';
