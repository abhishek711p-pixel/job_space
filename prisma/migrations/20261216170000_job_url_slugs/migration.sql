BEGIN;

ALTER TABLE "Job" ADD COLUMN "slug" TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX "Job_slug_key" ON "Job" ("slug") WHERE "slug" <> '';

CREATE FUNCTION assign_job_slug() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  base TEXT;
  candidate TEXT;
  suffix INTEGER := 1;
BEGIN
  base := trim(both '-' from left(regexp_replace(lower(NEW."title"), '[^a-z0-9]+', '-', 'g'), 64));
  IF base = '' OR base ~ '^[a-z0-9]{20,32}$' THEN
    base := CASE WHEN base = '' THEN 'job' ELSE 'job-' || base END;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('job-slug-assignment'));
  candidate := base;
  WHILE EXISTS (SELECT 1 FROM "Job" WHERE "slug" = candidate) LOOP
    suffix := suffix + 1;
    candidate := base || '-' || suffix;
  END LOOP;
  NEW."slug" := candidate;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "Job_assign_slug" BEFORE INSERT OR UPDATE OF "slug" ON "Job"
FOR EACH ROW WHEN (NEW."slug" = '') EXECUTE FUNCTION assign_job_slug();

DO $$
DECLARE
  job_id TEXT;
BEGIN
  FOR job_id IN SELECT "id" FROM "Job" ORDER BY "createdAt", "id" LOOP
    UPDATE "Job" SET "slug" = '' WHERE "id" = job_id;
  END LOOP;
END;
$$;
DROP INDEX "Job_slug_key";
CREATE UNIQUE INDEX "Job_slug_key" ON "Job" ("slug");

COMMIT;
