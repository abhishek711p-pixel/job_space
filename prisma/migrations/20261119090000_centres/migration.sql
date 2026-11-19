-- Centres move from code into the database, and each job picks its own.

-- CreateEnum
CREATE TYPE "CentreBrand" AS ENUM ('PW_SKILLS', 'PW_IOI', 'PW_PATHSHALA', 'PW_VIDYAPEETH');

-- CreateTable
CREATE TABLE "Centre" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "brand" "CentreBrand" NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Centre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobCentre" (
    "jobId" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,

    CONSTRAINT "JobCentre_pkey" PRIMARY KEY ("jobId","centreId")
);

-- The five centres the code used to list, with the same ids so existing bookings
-- keep pointing at them. PLACEHOLDERS: the pin is the city centre. Fix or turn
-- them off in Admin > Centres once the real list is in.
INSERT INTO "Centre" ("id", "name", "brand", "address", "city", "state", "latitude", "longitude", "updatedAt") VALUES
  ('noida-62', 'PW Skills Centre, Noida', 'PW_SKILLS', 'Sector 62, Noida', 'Noida', 'Uttar Pradesh', 28.5355, 77.391, CURRENT_TIMESTAMP),
  ('delhi-laxmi-nagar', 'PW Skills Centre, Delhi', 'PW_SKILLS', 'Laxmi Nagar, New Delhi', 'New Delhi', 'Delhi', 28.6139, 77.209, CURRENT_TIMESTAMP),
  ('bengaluru-hsr', 'PW Skills Centre, Bengaluru', 'PW_SKILLS', 'HSR Layout, Bengaluru', 'Bengaluru', 'Karnataka', 12.9716, 77.5946, CURRENT_TIMESTAMP),
  ('pune-kothrud', 'PW Skills Centre, Pune', 'PW_SKILLS', 'Kothrud, Pune', 'Pune', 'Maharashtra', 18.5204, 73.8567, CURRENT_TIMESTAMP),
  ('hyderabad-ameerpet', 'PW Skills Centre, Hyderabad', 'PW_SKILLS', 'Ameerpet, Hyderabad', 'Hyderabad', 'Telangana', 17.385, 78.4867, CURRENT_TIMESTAMP);

-- Any other centre id already on a booking gets a row too, turned off, so the
-- foreign key below can't fail.
INSERT INTO "Centre" ("id", "name", "brand", "address", "city", "state", "latitude", "longitude", "active", "updatedAt")
SELECT DISTINCT b."centreId", 'Old centre ' || b."centreId", 'PW_SKILLS'::"CentreBrand", '', '', '', 0, 0, false, CURRENT_TIMESTAMP
FROM "QualificationBooking" b
WHERE b."centreId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "Centre" c WHERE c."id" = b."centreId");

-- Jobs that already exist can be taken at every current centre, as before.
INSERT INTO "JobCentre" ("jobId", "centreId")
SELECT j."id", c."id" FROM "Job" j CROSS JOIN "Centre" c WHERE c."active" = true;

-- CreateIndex
CREATE INDEX "Centre_active_state_city_idx" ON "Centre"("active", "state", "city");
CREATE INDEX "JobCentre_centreId_idx" ON "JobCentre"("centreId");

-- AddForeignKey
ALTER TABLE "QualificationBooking" ADD CONSTRAINT "QualificationBooking_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Centre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "JobCentre" ADD CONSTRAINT "JobCentre_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JobCentre" ADD CONSTRAINT "JobCentre_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Centre"("id") ON DELETE CASCADE ON UPDATE CASCADE;
