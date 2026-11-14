-- CreateEnum
CREATE TYPE "ThemePref" AS ENUM ('LIGHT', 'DARK');

-- AlterTable
ALTER TABLE "User" ADD COLUMN "theme" "ThemePref";
