-- LineupX Assessments API: a test link per learner and slot, and results read from LineupX.
ALTER TABLE "QualificationBooking" ADD COLUMN "testUrl" TEXT;
ALTER TABLE "QualificationBooking" ADD COLUMN "testUrlUntil" TIMESTAMP(3);
ALTER TABLE "QualificationBooking" ADD COLUMN "resultCheckedAt" TIMESTAMP(3);
ALTER TABLE "QualificationBooking" ADD COLUMN "resultNote" TEXT;
ALTER TABLE "QualificationBooking" ADD COLUMN "violations" INTEGER;
