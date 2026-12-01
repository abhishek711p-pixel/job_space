-- Separate GitHub and LinkedIn links from portfolio URLs on learner profiles.
ALTER TABLE "LearnerProfile" ADD COLUMN "githubUrl" TEXT, ADD COLUMN "linkedinUrl" TEXT;
