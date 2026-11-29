-- Google and LinkedIn sign-in create an account without a mobile number.
ALTER TABLE "User" ALTER COLUMN "phone" DROP NOT NULL;
