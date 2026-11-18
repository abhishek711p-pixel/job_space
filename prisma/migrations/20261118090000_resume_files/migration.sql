-- Resumes become their own immutable rows. The profile points at the current one and
-- each application at the one it was sent with.

-- CreateTable
CREATE TABLE "ResumeFile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT,
    "data" BYTEA,
    "mime" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "size" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResumeFile_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "LearnerProfile" ADD COLUMN "resumeFileId" TEXT;
ALTER TABLE "Application" ADD COLUMN "resumeFileId" TEXT;

-- Move every existing resume into ResumeFile.
INSERT INTO "ResumeFile" ("id", "userId", "key", "data", "mime", "name", "size", "createdAt")
SELECT
    'rf' || substr(md5(random()::text || "userId"), 1, 23),
    "userId",
    "resumeKey",
    "resumeData",
    COALESCE("resumeMime", 'application/pdf'),
    COALESCE("resumeName", 'resume.pdf'),
    octet_length("resumeData"),
    COALESCE("resumeUploadedAt", CURRENT_TIMESTAMP)
FROM "LearnerProfile"
WHERE "resumeKey" IS NOT NULL OR "resumeData" IS NOT NULL;

UPDATE "LearnerProfile" AS lp
SET "resumeFileId" = rf."id"
FROM "ResumeFile" AS rf
WHERE rf."userId" = lp."userId";

-- Applications sent before this change get the resume the learner has now, the
-- closest record there is of what was sent.
UPDATE "Application" AS a
SET "resumeFileId" = lp."resumeFileId"
FROM "LearnerProfile" AS lp
WHERE lp."userId" = a."userId" AND lp."resumeFileId" IS NOT NULL;

-- AlterTable
ALTER TABLE "LearnerProfile" DROP COLUMN "resumeData",
DROP COLUMN "resumeKey",
DROP COLUMN "resumeMime",
DROP COLUMN "resumeName",
DROP COLUMN "resumeUploadedAt";

-- CreateIndex
CREATE UNIQUE INDEX "ResumeFile_key_key" ON "ResumeFile"("key");
CREATE INDEX "ResumeFile_userId_createdAt_idx" ON "ResumeFile"("userId", "createdAt" DESC);
CREATE UNIQUE INDEX "LearnerProfile_resumeFileId_key" ON "LearnerProfile"("resumeFileId");
CREATE INDEX "Application_resumeFileId_idx" ON "Application"("resumeFileId");

-- AddForeignKey
ALTER TABLE "ResumeFile" ADD CONSTRAINT "ResumeFile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearnerProfile" ADD CONSTRAINT "LearnerProfile_resumeFileId_fkey" FOREIGN KEY ("resumeFileId") REFERENCES "ResumeFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Application" ADD CONSTRAINT "Application_resumeFileId_fkey" FOREIGN KEY ("resumeFileId") REFERENCES "ResumeFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
