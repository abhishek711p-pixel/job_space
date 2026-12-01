-- Admin scalability: Category timestamps + composite keyset/trigram indexes across Category, Job, User, and QualificationBooking.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Category timestamps & indexes
ALTER TABLE "Category"
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX IF NOT EXISTS "Category_sortOrder_id_idx" ON "Category"("sortOrder", "id");
CREATE INDEX IF NOT EXISTS "Category_createdAt_id_idx" ON "Category"("createdAt" DESC, "id" DESC);
CREATE INDEX IF NOT EXISTS "Category_name_trgm_idx" ON "Category" USING GIN ("name" gin_trgm_ops);

-- Job admin keyset & filter indexes
CREATE INDEX IF NOT EXISTS "Job_admin_updated_idx" ON "Job"("updatedAt" DESC, "id" DESC);
CREATE INDEX IF NOT EXISTS "Job_admin_created_idx" ON "Job"("createdAt" DESC, "id" DESC);
CREATE INDEX IF NOT EXISTS "Job_admin_status_updated_idx" ON "Job"("status", "updatedAt" DESC, "id" DESC);
CREATE INDEX IF NOT EXISTS "Job_admin_cat_updated_idx" ON "Job"("categoryId", "updatedAt" DESC, "id" DESC);
CREATE INDEX IF NOT EXISTS "Job_admin_applicants_idx" ON "Job"("applicantsCount" DESC, "id" DESC);
CREATE INDEX IF NOT EXISTS "Job_admin_title_idx" ON "Job"("title" ASC, "id" ASC);

-- User admin keyset & trigram search indexes
CREATE INDEX IF NOT EXISTS "User_admin_created_idx" ON "User"("createdAt" DESC, "id" DESC);
CREATE INDEX IF NOT EXISTS "User_name_trgm_idx" ON "User" USING GIN ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "User_email_trgm_idx" ON "User" USING GIN ("email" gin_trgm_ops);

-- Booking recent listing index
CREATE INDEX IF NOT EXISTS "QualificationBooking_created_idx" ON "QualificationBooking"("createdAt" DESC, "id" DESC);
