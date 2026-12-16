-- Country change with multi-factor re-verification

DO $$ BEGIN
  CREATE TYPE "CountryChangeStatus" AS ENUM (
    'PENDING_VERIFICATION',
    'READY',
    'APPLIED',
    'CANCELLED',
    'REJECTED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "CountryChangeRequest" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "fromCountry" "CountryCode" NOT NULL,
  "toCountry" "CountryCode" NOT NULL,
  "status" "CountryChangeStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
  "emailVerifiedAt" TIMESTAMP(3),
  "phoneVerifiedAt" TIMESTAMP(3),
  "faceVerifiedAt" TIMESTAMP(3),
  "deviceReregisteredAt" TIMESTAMP(3),
  "phoneOtpHash" TEXT,
  "phoneOtpExpiresAt" TIMESTAMP(3),
  "emailTokenHash" TEXT,
  "emailTokenExpiresAt" TIMESTAMP(3),
  "faceStorageKey" TEXT,
  "newDeviceFingerprint" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CountryChangeRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CountryChangeRequest_userId_status_idx"
  ON "CountryChangeRequest"("userId", "status");

DO $$ BEGIN
  ALTER TABLE "CountryChangeRequest" ADD CONSTRAINT "CountryChangeRequest_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
