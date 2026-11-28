-- Learner photos for the profile and the PW Job Passport.
ALTER TABLE "User" ADD COLUMN "photoVersion" INTEGER;
ALTER TABLE "User" ADD COLUMN "oauthPhotoUrl" TEXT;

CREATE TABLE "UserPhoto" (
    "userId" TEXT NOT NULL,
    "key" TEXT,
    "data" BYTEA,
    "mime" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPhoto_pkey" PRIMARY KEY ("userId")
);

CREATE UNIQUE INDEX "UserPhoto_key_key" ON "UserPhoto"("key");

ALTER TABLE "UserPhoto" ADD CONSTRAINT "UserPhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
