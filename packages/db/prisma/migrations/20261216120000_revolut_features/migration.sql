-- Revolut-inspired people payments, pots, subscriptions

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "handle" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "User_handle_key" ON "User"("handle");

ALTER TABLE "SavingsPlan" ADD COLUMN IF NOT EXISTS "goalTargetMinor" BIGINT;

DO $$ BEGIN
  CREATE TYPE "MoneyRequestStatus" AS ENUM ('OPEN', 'PAID', 'CANCELLED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "MoneyRequest" (
  "id" TEXT NOT NULL,
  "fromUserId" TEXT NOT NULL,
  "toUserId" TEXT,
  "toHandle" TEXT,
  "assetCode" "AssetCode" NOT NULL,
  "amountMinor" BIGINT NOT NULL,
  "note" TEXT,
  "splitGroupId" TEXT,
  "status" "MoneyRequestStatus" NOT NULL DEFAULT 'OPEN',
  "paidTransferId" TEXT,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MoneyRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "MoneyRequest_fromUserId_createdAt_idx" ON "MoneyRequest"("fromUserId", "createdAt");
CREATE INDEX IF NOT EXISTS "MoneyRequest_toUserId_status_idx" ON "MoneyRequest"("toUserId", "status");
CREATE INDEX IF NOT EXISTS "MoneyRequest_splitGroupId_idx" ON "MoneyRequest"("splitGroupId");

DO $$ BEGIN
  ALTER TABLE "MoneyRequest" ADD CONSTRAINT "MoneyRequest_fromUserId_fkey"
    FOREIGN KEY ("fromUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "MoneyRequest" ADD CONSTRAINT "MoneyRequest_toUserId_fkey"
    FOREIGN KEY ("toUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "RecurringTransferStatus" AS ENUM ('ACTIVE', 'PAUSED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "RecurringTransfer" (
  "id" TEXT NOT NULL,
  "fromUserId" TEXT NOT NULL,
  "toUserId" TEXT NOT NULL,
  "assetCode" "AssetCode" NOT NULL,
  "amountMinor" BIGINT NOT NULL,
  "interval" "SavingsInterval" NOT NULL,
  "status" "RecurringTransferStatus" NOT NULL DEFAULT 'ACTIVE',
  "nextRunAt" TIMESTAMP(3) NOT NULL,
  "memo" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RecurringTransfer_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "RecurringTransfer_fromUserId_status_idx" ON "RecurringTransfer"("fromUserId", "status");
CREATE INDEX IF NOT EXISTS "RecurringTransfer_status_nextRunAt_idx" ON "RecurringTransfer"("status", "nextRunAt");

DO $$ BEGIN
  ALTER TABLE "RecurringTransfer" ADD CONSTRAINT "RecurringTransfer_fromUserId_fkey"
    FOREIGN KEY ("fromUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "RecurringTransfer" ADD CONSTRAINT "RecurringTransfer_toUserId_fkey"
    FOREIGN KEY ("toUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'PAUSED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "Subscription" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "merchantName" TEXT NOT NULL,
  "category" TEXT,
  "assetCode" "AssetCode" NOT NULL,
  "amountMinor" BIGINT NOT NULL,
  "interval" "SavingsInterval" NOT NULL,
  "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
  "nextChargeAt" TIMESTAMP(3),
  "autoPay" BOOLEAN NOT NULL DEFAULT false,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Subscription_userId_status_idx" ON "Subscription"("userId", "status");

DO $$ BEGIN
  ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
