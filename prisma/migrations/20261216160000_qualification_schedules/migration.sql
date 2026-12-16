CREATE TABLE "QualificationSchedule" (
  "scope" TEXT NOT NULL,
  "day" TEXT NOT NULL,
  "times" TEXT[] NOT NULL,
  CONSTRAINT "QualificationSchedule_pkey" PRIMARY KEY ("scope", "day")
);

CREATE INDEX "QualificationBooking_mode_slotAt_idx" ON "QualificationBooking" ("mode", "slotAt");
