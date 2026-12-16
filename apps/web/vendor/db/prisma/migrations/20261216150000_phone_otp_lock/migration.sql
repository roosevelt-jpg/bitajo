-- Phone OTP + immutable phone after verification

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "phoneVerifiedAt" TIMESTAMP(3);

DO $$ BEGIN
  CREATE TYPE "PhoneOtpPurpose" AS ENUM ('SIGNUP', 'COUNTRY_CHANGE', 'ADMIN_CHANGE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "PhoneOtpChallenge" (
  "id" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "purpose" "PhoneOtpPurpose" NOT NULL DEFAULT 'SIGNUP',
  "codeHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "verifiedAt" TIMESTAMP(3),
  "claimTokenHash" TEXT,
  "claimExpiresAt" TIMESTAMP(3),
  "userId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PhoneOtpChallenge_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PhoneOtpChallenge_phone_purpose_createdAt_idx"
  ON "PhoneOtpChallenge"("phone", "purpose", "createdAt");

DO $$ BEGIN
  ALTER TABLE "PhoneOtpChallenge" ADD CONSTRAINT "PhoneOtpChallenge_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
