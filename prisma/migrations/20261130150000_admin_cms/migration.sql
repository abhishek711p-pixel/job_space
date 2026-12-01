-- Admin Content Management System: draft state and immutable published revisions.
CREATE TABLE "CmsRevision" (
    "id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "summary" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "publishedBy" TEXT NOT NULL,
    "restoredFromId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CmsRevision_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CmsConfigState" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "draftData" JSONB NOT NULL,
    "draftUpdatedBy" TEXT,
    "draftUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedRevisionId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CmsConfigState_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CmsRevision_version_key" ON "CmsRevision"("version");
CREATE INDEX "CmsRevision_version_idx" ON "CmsRevision"("version" DESC);
CREATE UNIQUE INDEX "CmsConfigState_publishedRevisionId_key" ON "CmsConfigState"("publishedRevisionId");

ALTER TABLE "CmsConfigState"
ADD CONSTRAINT "CmsConfigState_publishedRevisionId_fkey"
FOREIGN KEY ("publishedRevisionId") REFERENCES "CmsRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;
