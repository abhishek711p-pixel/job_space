-- Salary moves from LPA as a float (8.5) to annual INR as an integer (850000).
-- Existing rows are converted, not dropped.
ALTER TABLE "Job"
  ALTER COLUMN "salaryMin" SET DATA TYPE INTEGER USING ROUND("salaryMin" * 100000)::INTEGER,
  ALTER COLUMN "salaryMax" SET DATA TYPE INTEGER USING ROUND("salaryMax" * 100000)::INTEGER;
