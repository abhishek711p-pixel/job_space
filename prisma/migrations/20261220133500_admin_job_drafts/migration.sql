CREATE TABLE "AdminJobDraft" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "values" JSONB NOT NULL,
    "jobId" TEXT,
    "logoData" BYTEA,
    "logoMime" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AdminJobDraft_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AdminJobDraft_jobId_key" ON "AdminJobDraft"("jobId");
