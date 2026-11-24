-- Job.applicantsCount was seeded with made up numbers and never went down when
-- applications were deleted (for example when a user is removed). Recount it from
-- real applications, then let the database keep it exact.
UPDATE "Job" j
SET "applicantsCount" = COALESCE(
  (SELECT COUNT(*) FROM "Application" a WHERE a."jobId" = j."id"), 0
);

CREATE FUNCTION job_applicants_count() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE "Job" SET "applicantsCount" = "applicantsCount" + 1 WHERE "id" = NEW."jobId";
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE "Job" SET "applicantsCount" = GREATEST("applicantsCount" - 1, 0) WHERE "id" = OLD."jobId";
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER application_count_job
AFTER INSERT OR DELETE ON "Application"
FOR EACH ROW EXECUTE FUNCTION job_applicants_count();
