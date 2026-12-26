ALTER TABLE "QualificationBooking" ADD COLUMN "requestedSkills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
