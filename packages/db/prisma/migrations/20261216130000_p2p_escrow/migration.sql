-- P2P escrow exchange offers

DO $$ BEGIN
  CREATE TYPE "P2pOfferStatus" AS ENUM ('OPEN', 'SETTLED', 'CANCELLED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "P2pOffer" (
  "id" TEXT NOT NULL,
  "makerId" TEXT NOT NULL,
  "takerId" TEXT,
  "sellAsset" "AssetCode" NOT NULL,
  "sellAmountMinor" BIGINT NOT NULL,
  "wantAsset" "AssetCode" NOT NULL,
  "wantAmountMinor" BIGINT NOT NULL,
  "feeBps" INTEGER NOT NULL DEFAULT 50,
  "feeMinor" BIGINT NOT NULL DEFAULT 0,
  "status" "P2pOfferStatus" NOT NULL DEFAULT 'OPEN',
  "note" TEXT,
  "lockJournalId" TEXT,
  "settleJournalId" TEXT,
  "idempotencyKey" TEXT,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "P2pOffer_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "P2pOffer_idempotencyKey_key" ON "P2pOffer"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "P2pOffer_status_createdAt_idx" ON "P2pOffer"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "P2pOffer_makerId_status_idx" ON "P2pOffer"("makerId", "status");
CREATE INDEX IF NOT EXISTS "P2pOffer_sellAsset_wantAsset_status_idx" ON "P2pOffer"("sellAsset", "wantAsset", "status");

DO $$ BEGIN
  ALTER TABLE "P2pOffer" ADD CONSTRAINT "P2pOffer_makerId_fkey"
    FOREIGN KEY ("makerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "P2pOffer" ADD CONSTRAINT "P2pOffer_takerId_fkey"
    FOREIGN KEY ("takerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
