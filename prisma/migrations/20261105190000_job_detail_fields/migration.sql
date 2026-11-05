-- Fields for the public job detail page and company profile.
ALTER TABLE "Company"
  ADD COLUMN "description" TEXT,
  ADD COLUMN "foundedYear" INTEGER,
  ADD COLUMN "teamSize" TEXT,
  ADD COLUMN "stage" TEXT,
  ADD COLUMN "website" TEXT;

ALTER TABLE "Job"
  ADD COLUMN "fixedPayMin" INTEGER,
  ADD COLUMN "fixedPayMax" INTEGER,
  ADD COLUMN "variablePay" TEXT,
  ADD COLUMN "joiningTimeline" TEXT,
  ADD COLUMN "officeDaysPerWeek" INTEGER,
  ADD COLUMN "teamDescription" TEXT,
  ADD COLUMN "reportsTo" TEXT,
  ADD COLUMN "responsibilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "mustHaves" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "goodToHaves" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "tools" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "education" TEXT,
  ADD COLUMN "benefits" JSONB,
  ADD COLUMN "workDetails" TEXT,
  ADD COLUMN "qualificationChecks" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "hiringProcess" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "roleDetails" TEXT,
  ADD COLUMN "postedByName" TEXT,
  ADD COLUMN "postedByRole" TEXT,
  ADD COLUMN "replyTimeDays" INTEGER;
