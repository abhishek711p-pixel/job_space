-- Scale: database side full text search, typo tolerant matching and feed indexes.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Weighted search vector, kept fresh by triggers (title A, skills B, company C, city D).
ALTER TABLE "Job" ADD COLUMN "searchVector" tsvector;

CREATE OR REPLACE FUNCTION job_search_vector_refresh() RETURNS trigger AS $$
DECLARE
  company_name text;
BEGIN
  SELECT "name" INTO company_name FROM "Company" WHERE "id" = NEW."companyId";
  NEW."searchVector" :=
    setweight(to_tsvector('english', coalesce(NEW."title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce(array_to_string(NEW."skills", ' '), '')), 'B') ||
    setweight(to_tsvector('english', coalesce(company_name, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(NEW."city", '')), 'D');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

CREATE TRIGGER job_search_vector_refresh
  BEFORE INSERT OR UPDATE OF "title", "skills", "city", "companyId" ON "Job"
  FOR EACH ROW EXECUTE FUNCTION job_search_vector_refresh();

-- A company rename re-indexes that company's jobs.
CREATE OR REPLACE FUNCTION company_name_reindex_jobs() RETURNS trigger AS $$
BEGIN
  IF NEW."name" IS DISTINCT FROM OLD."name" THEN
    UPDATE "Job" SET "title" = "title" WHERE "companyId" = NEW."id";
  END IF;
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

CREATE TRIGGER company_name_reindex_jobs
  AFTER UPDATE OF "name" ON "Company"
  FOR EACH ROW EXECUTE FUNCTION company_name_reindex_jobs();

-- Backfill existing rows.
UPDATE "Job" SET "title" = "title";

-- 2. Indexes that match the real queries.
DROP INDEX IF EXISTS "Job_status_audience_publishedAt_idx";
DROP INDEX IF EXISTS "Job_city_idx";
DROP INDEX IF EXISTS "Job_categoryId_idx";

CREATE INDEX "Job_public_feed_idx" ON "Job"("status", "audience", "publishedAt" DESC, "id" DESC);
CREATE INDEX "Job_category_feed_idx" ON "Job"("categoryId", "status", "publishedAt" DESC);
CREATE INDEX "Job_searchVector_idx" ON "Job" USING GIN ("searchVector");
CREATE INDEX "Job_title_trgm_idx" ON "Job" USING GIN ("title" gin_trgm_ops);
CREATE INDEX "Job_city_trgm_idx" ON "Job" USING GIN ("city" gin_trgm_ops);
CREATE INDEX "Job_searchText_trgm_idx" ON "Job" USING GIN ("searchText" gin_trgm_ops);
CREATE INDEX "Job_companyId_idx" ON "Job"("companyId");
