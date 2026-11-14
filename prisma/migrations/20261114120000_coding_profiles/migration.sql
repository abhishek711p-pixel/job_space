-- AlterTable
ALTER TABLE "LearnerProfile" ADD COLUMN "codingLinks" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN "codingResult" JSONB,
ADD COLUMN "codingScore" INTEGER,
ADD COLUMN "codingSyncedAt" TIMESTAMP(3),
ADD COLUMN "codingQueued" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "codingNextTryAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "LearnerProfile_codingQueued_codingNextTryAt_idx" ON "LearnerProfile"("codingQueued", "codingNextTryAt");
