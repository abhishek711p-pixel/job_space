-- Job search covers more of each job: category, tools, must-haves, qualification,
-- summary, description, job type, work mode and "fresher". Weights keep the title first:
--   A title
--   B skills, tools, category
--   C company, must-haves
--   D city, job type, work mode, fresher, qualification, summary, description
-- Same GIN index ("Job_searchVector_idx"), so no new index is needed.

CREATE OR REPLACE FUNCTION job_search_vector_refresh() RETURNS trigger AS $$
DECLARE
  company_name text;
  category_name text;
BEGIN
  SELECT "name" INTO company_name FROM "Company" WHERE "id" = NEW."companyId";
  SELECT "name" INTO category_name FROM "Category" WHERE "id" = NEW."categoryId";
  NEW."searchVector" :=
    setweight(to_tsvector('english', coalesce(NEW."title", '')), 'A') ||
    setweight(to_tsvector('english',
      coalesce(array_to_string(NEW."skills", ' '), '') || ' ' ||
      coalesce(array_to_string(NEW."tools", ' '), '') || ' ' ||
      coalesce(category_name, '')), 'B') ||
    setweight(to_tsvector('english',
      coalesce(company_name, '') || ' ' ||
      coalesce(array_to_string(NEW."mustHaves", ' '), '')), 'C') ||
    setweight(to_tsvector('english',
      coalesce(NEW."city", '') || ' ' ||
      CASE NEW."type"
        WHEN 'FULL_TIME' THEN 'full time'
        WHEN 'PART_TIME' THEN 'part time'
        WHEN 'INTERNSHIP' THEN 'internship intern'
        WHEN 'CONTRACT' THEN 'contract'
        ELSE '' END || ' ' ||
      CASE NEW."workMode"
        WHEN 'REMOTE' THEN 'remote'
        WHEN 'HYBRID' THEN 'hybrid'
        WHEN 'ON_SITE' THEN 'onsite on site office'
        ELSE '' END || ' ' ||
      CASE WHEN NEW."fresher" THEN 'fresher freshers' ELSE '' END || ' ' ||
      coalesce(NEW."education", '') || ' ' ||
      coalesce(NEW."summary", '') || ' ' ||
      coalesce(NEW."description", '')), 'D');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS job_search_vector_refresh ON "Job";
CREATE TRIGGER job_search_vector_refresh
  BEFORE INSERT OR UPDATE OF "title", "skills", "tools", "mustHaves", "city", "companyId",
    "categoryId", "type", "workMode", "fresher", "education", "summary", "description" ON "Job"
  FOR EACH ROW EXECUTE FUNCTION job_search_vector_refresh();

-- A category rename re-indexes that category's jobs, like a company rename already does.
CREATE OR REPLACE FUNCTION category_name_reindex_jobs() RETURNS trigger AS $$
BEGIN
  IF NEW."name" IS DISTINCT FROM OLD."name" THEN
    UPDATE "Job" SET "title" = "title" WHERE "categoryId" = NEW."id";
  END IF;
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS category_name_reindex_jobs ON "Category";
CREATE TRIGGER category_name_reindex_jobs
  AFTER UPDATE OF "name" ON "Category"
  FOR EACH ROW EXECUTE FUNCTION category_name_reindex_jobs();

-- Backfill existing rows.
UPDATE "Job" SET "title" = "title";
