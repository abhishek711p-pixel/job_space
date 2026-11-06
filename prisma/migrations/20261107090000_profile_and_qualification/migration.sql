-- CreateEnum
CREATE TYPE "NoticePeriod" AS ENUM ('IMMEDIATE', 'DAYS_15', 'DAYS_30', 'DAYS_60', 'DAYS_90');

-- CreateEnum
CREATE TYPE "ProfileSource" AS ENUM ('RESUME', 'LINKEDIN', 'MANUAL');

-- CreateEnum
CREATE TYPE "RoundMode" AS ENUM ('ONLINE', 'CENTRE');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('BOOKED', 'CANCELLED', 'ABSENT', 'RESULT_DECLARED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN "college" TEXT,
ADD COLUMN "gradYear" INTEGER,
ADD COLUMN "city" TEXT;

-- CreateTable
CREATE TABLE "LearnerProfile" (
    "userId" TEXT NOT NULL,
    "source" "ProfileSource",
    "experiences" JSONB NOT NULL DEFAULT '[]',
    "education" JSONB NOT NULL DEFAULT '[]',
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "targetRole" TEXT,
    "totalExpYears" INTEGER,
    "expectedCtc" INTEGER,
    "currentCtc" INTEGER,
    "noticePeriod" "NoticePeriod",
    "workModes" "WorkMode"[] DEFAULT ARRAY[]::"WorkMode"[],
    "portfolioUrl" TEXT,
    "resumeData" BYTEA,
    "resumeMime" TEXT,
    "resumeName" TEXT,
    "resumeUploadedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearnerProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "QualificationBooking" (
    "id" TEXT NOT NULL,
    "passCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "jobId" TEXT,
    "mode" "RoundMode" NOT NULL,
    "centreId" TEXT,
    "slotAt" TIMESTAMP(3) NOT NULL,
    "durationMin" INTEGER NOT NULL,
    "questions" INTEGER NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'BOOKED',
    "scorePercent" INTEGER,
    "areaScores" JSONB,
    "level" INTEGER,
    "resultAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QualificationBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Passport" (
    "id" TEXT NOT NULL,
    "hunterId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "track" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "round" "RoundMode" NOT NULL,
    "areaScores" JSONB NOT NULL,
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "applicationsTotal" INTEGER NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validTo" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Passport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "QualificationBooking_passCode_key" ON "QualificationBooking"("passCode");

-- CreateIndex
CREATE INDEX "QualificationBooking_userId_slotAt_idx" ON "QualificationBooking"("userId", "slotAt" DESC);

-- CreateIndex
CREATE INDEX "QualificationBooking_status_slotAt_idx" ON "QualificationBooking"("status", "slotAt");

-- CreateIndex
CREATE INDEX "QualificationBooking_centreId_slotAt_idx" ON "QualificationBooking"("centreId", "slotAt");

-- CreateIndex
CREATE UNIQUE INDEX "Passport_hunterId_key" ON "Passport"("hunterId");

-- CreateIndex
CREATE UNIQUE INDEX "Passport_bookingId_key" ON "Passport"("bookingId");

-- CreateIndex
CREATE INDEX "Passport_userId_validTo_idx" ON "Passport"("userId", "validTo" DESC);

-- AddForeignKey
ALTER TABLE "LearnerProfile" ADD CONSTRAINT "LearnerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QualificationBooking" ADD CONSTRAINT "QualificationBooking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QualificationBooking" ADD CONSTRAINT "QualificationBooking_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Passport" ADD CONSTRAINT "Passport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Passport" ADD CONSTRAINT "Passport_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "QualificationBooking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
