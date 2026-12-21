import { createHash, randomUUID } from "node:crypto";
import { Logger } from "@nestjs/common";
import type { PrismaClient } from "@bitajo/db";

/** Tables the account pages query that were added to the Prisma schema after the recorded migrations. */
export const ACCOUNT_SCHEMA_SQL = `-- CreateEnum
CREATE TYPE "GiftCardOrderStatus" AS ENUM ('SUBMITTED', 'FRAUD_REVIEW', 'APPROVED', 'REJECTED', 'SETTLED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BillPaymentStatus" AS ENUM ('PENDING', 'SUBMITTED', 'FAILED', 'SETTLED');

-- CreateEnum
CREATE TYPE "VirtualCardStatus" AS ENUM ('ACTIVE', 'FROZEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "ThreeDsStatus" AS ENUM ('PENDING', 'APPROVED', 'DENIED');

-- CreateEnum
CREATE TYPE "SavingsInterval" AS ENUM ('daily', 'weekly', 'monthly');

-- CreateEnum
CREATE TYPE "SavingsPlanStatus" AS ENUM ('ACTIVE', 'PAUSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SavingsExecutionStatus" AS ENUM ('PENDING', 'POSTED', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "CheckoutStatus" AS ENUM ('OPEN', 'PAID', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ReferralRewardStatus" AS ENUM ('PENDING', 'QUALIFIED', 'PAID', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OrgMemberRole" AS ENUM ('OWNER', 'ADMIN', 'DEVELOPER', 'VIEWER');

-- CreateEnum
CREATE TYPE "KybStatus" AS ENUM ('NOT_STARTED', 'PENDING', 'APPROVED', 'REJECTED', 'NEEDS_REVIEW');

-- CreateEnum
CREATE TYPE "OutboundWebhookStatus" AS ENUM ('PENDING', 'DELIVERED', 'FAILED');

-- CreateTable
CREATE TABLE "UsdReceiveAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerRef" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "routingNumber" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "swiftCode" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UsdReceiveAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftCardOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "faceValueMinor" BIGINT NOT NULL,
    "faceCurrency" "AssetCode" NOT NULL DEFAULT 'USD',
    "settlementAsset" "AssetCode" NOT NULL,
    "settlementMinor" BIGINT NOT NULL DEFAULT 0,
    "status" "GiftCardOrderStatus" NOT NULL DEFAULT 'SUBMITTED',
    "fraudDecision" TEXT,
    "riskScore" INTEGER,
    "provider" TEXT NOT NULL,
    "providerRef" TEXT NOT NULL,
    "codeOrImageRef" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "journalEntryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GiftCardOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillPayment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "billerId" TEXT NOT NULL,
    "billerName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "customerRef" TEXT NOT NULL,
    "assetCode" "AssetCode" NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "status" "BillPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "provider" TEXT NOT NULL,
    "providerRef" TEXT,
    "token" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "journalEntryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BillPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VirtualCard" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerCardId" TEXT NOT NULL,
    "last4" TEXT NOT NULL,
    "panToken" TEXT NOT NULL,
    "expMonth" INTEGER NOT NULL,
    "expYear" INTEGER NOT NULL,
    "status" "VirtualCardStatus" NOT NULL DEFAULT 'ACTIVE',
    "currency" "AssetCode" NOT NULL DEFAULT 'USD',
    "dailyLimitMinor" BIGINT NOT NULL,
    "monthlyLimitMinor" BIGINT NOT NULL,
    "mccBlocks" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "onlineEnabled" BOOLEAN NOT NULL DEFAULT true,
    "atmEnabled" BOOLEAN NOT NULL DEFAULT false,
    "pinSet" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VirtualCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CardTopUp" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "assetCode" "AssetCode" NOT NULL DEFAULT 'USD',
    "provider" TEXT NOT NULL,
    "providerRef" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "journalEntryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CardTopUp_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CardThreeDsChallenge" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "merchantName" TEXT NOT NULL,
    "status" "ThreeDsStatus" NOT NULL DEFAULT 'PENDING',
    "acsUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "CardThreeDsChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavingsPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assetCode" "AssetCode" NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "interval" "SavingsInterval" NOT NULL,
    "status" "SavingsPlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "nextRunAt" TIMESTAMP(3) NOT NULL,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavingsPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavingsExecution" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "assetCode" "AssetCode" NOT NULL,
    "status" "SavingsExecutionStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT NOT NULL,
    "journalEntryId" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavingsExecution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CheckoutSession" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT,
    "merchantUserId" TEXT,
    "payerUserId" TEXT,
    "assetCode" "AssetCode" NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "status" "CheckoutStatus" NOT NULL DEFAULT 'OPEN',
    "description" TEXT,
    "successUrl" TEXT,
    "cancelUrl" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "journalEntryId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CheckoutSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferralCode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReferralCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferralAttribution" (
    "id" TEXT NOT NULL,
    "referrerId" TEXT NOT NULL,
    "refereeId" TEXT NOT NULL,
    "codeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReferralAttribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferralReward" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "refereeId" TEXT,
    "amountMinor" BIGINT NOT NULL,
    "assetCode" "AssetCode" NOT NULL DEFAULT 'USD',
    "status" "ReferralRewardStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT NOT NULL,
    "journalEntryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),

    CONSTRAINT "ReferralReward_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "sandbox" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrgMember" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "OrgMemberRole" NOT NULL DEFAULT 'DEVELOPER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrgMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KybCase" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "status" "KybStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "companyName" TEXT,
    "registrationNo" TEXT,
    "decisionNote" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KybCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApiKey" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "keyPrefix" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "sandbox" BOOLEAN NOT NULL DEFAULT true,
    "lastUsedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApiKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookEndpoint" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "events" TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookEndpoint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutboundWebhookDelivery" (
    "id" TEXT NOT NULL,
    "endpointId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "OutboundWebhookStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OutboundWebhookDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UsdReceiveAccount_userId_idx" ON "UsdReceiveAccount"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UsdReceiveAccount_provider_providerRef_key" ON "UsdReceiveAccount"("provider", "providerRef");

-- CreateIndex
CREATE UNIQUE INDEX "UsdReceiveAccount_provider_accountNumber_key" ON "UsdReceiveAccount"("provider", "accountNumber");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCardOrder_idempotencyKey_key" ON "GiftCardOrder"("idempotencyKey");

-- CreateIndex
CREATE INDEX "GiftCardOrder_userId_createdAt_idx" ON "GiftCardOrder"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "GiftCardOrder_status_createdAt_idx" ON "GiftCardOrder"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCardOrder_provider_providerRef_key" ON "GiftCardOrder"("provider", "providerRef");

-- CreateIndex
CREATE UNIQUE INDEX "BillPayment_idempotencyKey_key" ON "BillPayment"("idempotencyKey");

-- CreateIndex
CREATE INDEX "BillPayment_userId_createdAt_idx" ON "BillPayment"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "BillPayment_provider_providerRef_idx" ON "BillPayment"("provider", "providerRef");

-- CreateIndex
CREATE INDEX "VirtualCard_userId_idx" ON "VirtualCard"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "VirtualCard_provider_providerCardId_key" ON "VirtualCard"("provider", "providerCardId");

-- CreateIndex
CREATE UNIQUE INDEX "CardTopUp_idempotencyKey_key" ON "CardTopUp"("idempotencyKey");

-- CreateIndex
CREATE INDEX "CardTopUp_cardId_createdAt_idx" ON "CardTopUp"("cardId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CardTopUp_provider_providerRef_key" ON "CardTopUp"("provider", "providerRef");

-- CreateIndex
CREATE UNIQUE INDEX "CardThreeDsChallenge_challengeId_key" ON "CardThreeDsChallenge"("challengeId");

-- CreateIndex
CREATE INDEX "CardThreeDsChallenge_cardId_createdAt_idx" ON "CardThreeDsChallenge"("cardId", "createdAt");

-- CreateIndex
CREATE INDEX "SavingsPlan_userId_status_idx" ON "SavingsPlan"("userId", "status");

-- CreateIndex
CREATE INDEX "SavingsPlan_status_nextRunAt_idx" ON "SavingsPlan"("status", "nextRunAt");

-- CreateIndex
CREATE UNIQUE INDEX "SavingsExecution_idempotencyKey_key" ON "SavingsExecution"("idempotencyKey");

-- CreateIndex
CREATE INDEX "SavingsExecution_planId_createdAt_idx" ON "SavingsExecution"("planId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CheckoutSession_idempotencyKey_key" ON "CheckoutSession"("idempotencyKey");

-- CreateIndex
CREATE INDEX "CheckoutSession_status_expiresAt_idx" ON "CheckoutSession"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "CheckoutSession_organizationId_createdAt_idx" ON "CheckoutSession"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "CheckoutSession_payerUserId_createdAt_idx" ON "CheckoutSession"("payerUserId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ReferralCode_userId_key" ON "ReferralCode"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ReferralCode_code_key" ON "ReferralCode"("code");

-- CreateIndex
CREATE UNIQUE INDEX "ReferralAttribution_refereeId_key" ON "ReferralAttribution"("refereeId");

-- CreateIndex
CREATE INDEX "ReferralAttribution_referrerId_idx" ON "ReferralAttribution"("referrerId");

-- CreateIndex
CREATE UNIQUE INDEX "ReferralReward_idempotencyKey_key" ON "ReferralReward"("idempotencyKey");

-- CreateIndex
CREATE INDEX "ReferralReward_userId_status_idx" ON "ReferralReward"("userId", "status");

-- CreateIndex
CREATE INDEX "Organization_countryCode_idx" ON "Organization"("countryCode");

-- CreateIndex
CREATE INDEX "OrgMember_userId_idx" ON "OrgMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "OrgMember_organizationId_userId_key" ON "OrgMember"("organizationId", "userId");

-- CreateIndex
CREATE INDEX "KybCase_organizationId_status_idx" ON "KybCase"("organizationId", "status");

-- CreateIndex
CREATE INDEX "ApiKey_organizationId_idx" ON "ApiKey"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "ApiKey_keyPrefix_key" ON "ApiKey"("keyPrefix");

-- CreateIndex
CREATE INDEX "WebhookEndpoint_organizationId_idx" ON "WebhookEndpoint"("organizationId");

-- CreateIndex
CREATE INDEX "OutboundWebhookDelivery_endpointId_createdAt_idx" ON "OutboundWebhookDelivery"("endpointId", "createdAt");

-- CreateIndex
CREATE INDEX "OutboundWebhookDelivery_status_createdAt_idx" ON "OutboundWebhookDelivery"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "UsdReceiveAccount" ADD CONSTRAINT "UsdReceiveAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftCardOrder" ADD CONSTRAINT "GiftCardOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftCardOrder" ADD CONSTRAINT "GiftCardOrder_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillPayment" ADD CONSTRAINT "BillPayment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillPayment" ADD CONSTRAINT "BillPayment_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VirtualCard" ADD CONSTRAINT "VirtualCard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardTopUp" ADD CONSTRAINT "CardTopUp_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "VirtualCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardTopUp" ADD CONSTRAINT "CardTopUp_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardThreeDsChallenge" ADD CONSTRAINT "CardThreeDsChallenge_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "VirtualCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsPlan" ADD CONSTRAINT "SavingsPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsExecution" ADD CONSTRAINT "SavingsExecution_planId_fkey" FOREIGN KEY ("planId") REFERENCES "SavingsPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsExecution" ADD CONSTRAINT "SavingsExecution_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckoutSession" ADD CONSTRAINT "CheckoutSession_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckoutSession" ADD CONSTRAINT "CheckoutSession_payerUserId_fkey" FOREIGN KEY ("payerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckoutSession" ADD CONSTRAINT "CheckoutSession_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferralCode" ADD CONSTRAINT "ReferralCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferralAttribution" ADD CONSTRAINT "ReferralAttribution_referrerId_fkey" FOREIGN KEY ("referrerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferralAttribution" ADD CONSTRAINT "ReferralAttribution_refereeId_fkey" FOREIGN KEY ("refereeId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferralAttribution" ADD CONSTRAINT "ReferralAttribution_codeId_fkey" FOREIGN KEY ("codeId") REFERENCES "ReferralCode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferralReward" ADD CONSTRAINT "ReferralReward_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferralReward" ADD CONSTRAINT "ReferralReward_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrgMember" ADD CONSTRAINT "OrgMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrgMember" ADD CONSTRAINT "OrgMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KybCase" ADD CONSTRAINT "KybCase_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApiKey" ADD CONSTRAINT "ApiKey_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebhookEndpoint" ADD CONSTRAINT "WebhookEndpoint_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutboundWebhookDelivery" ADD CONSTRAINT "OutboundWebhookDelivery_endpointId_fkey" FOREIGN KEY ("endpointId") REFERENCES "WebhookEndpoint"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

`;

const MIGRATION_NAME = "20261214190000_account_tables";

function statements(sql: string): string[] {
  return sql
    .split(/;\s*\n/)
    .map((part) => part.replace(/^--.*$/gm, "").trim())
    .filter((part) => part.length > 0);
}

function alreadyPresent(message: string): boolean {
  return /already exists|duplicate/i.test(message);
}

export async function ensureAccountSchema(prisma: PrismaClient): Promise<void> {
  const logger = new Logger("AccountSchema");
  for (const statement of statements(ACCOUNT_SCHEMA_SQL)) {
    try {
      await prisma.$executeRawUnsafe(statement);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!alreadyPresent(message)) {
        logger.error(`Account schema statement failed: ${message}`);
        throw err;
      }
    }
  }

  const checksum = createHash("sha256").update(ACCOUNT_SCHEMA_SQL).digest("hex");
  try {
    const existing = await prisma.$queryRaw<Array<{ migration_name: string }>>`
      SELECT migration_name FROM "_prisma_migrations" WHERE migration_name = ${MIGRATION_NAME}
    `;
    if (existing.length === 0) {
      await prisma.$executeRaw`
        INSERT INTO "_prisma_migrations"
          (id, checksum, finished_at, migration_name, started_at, applied_steps_count)
        VALUES
          (${randomUUID()}, ${checksum}, NOW(), ${MIGRATION_NAME}, NOW(), 1)
      `;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (!/does not exist/i.test(message)) {
      logger.warn(`Could not record account schema migration: ${message}`);
    }
  }
  for (const statement of [
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "avatarData" TEXT`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "notificationReadAt" TIMESTAMP(3)`,
    `ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "lastIp" TEXT`,
    `ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "city" TEXT`,
    `ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "country" TEXT`,
    `ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "region" TEXT`,
    `ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "areaCode" TEXT`,
    `ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "imei" TEXT`,
    `ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "userAgent" TEXT`,
    `ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "timezone" TEXT`,
    `ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "locale" TEXT`,
    `ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "city" TEXT`,
    `ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "country" TEXT`,
    `ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "region" TEXT`,
    `ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "areaCode" TEXT`,
    `ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "fingerprint" TEXT`,
    `ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "imei" TEXT`,
    `ALTER TABLE "VirtualCard" ADD COLUMN IF NOT EXISTS "product" TEXT NOT NULL DEFAULT 'cobalt'`,
    `ALTER TABLE "VirtualCard" ADD COLUMN IF NOT EXISTS "form" TEXT NOT NULL DEFAULT 'VIRTUAL'`,
    `ALTER TABLE "VirtualCard" ADD COLUMN IF NOT EXISTS "color" TEXT NOT NULL DEFAULT 'cobalt'`,
    `ALTER TABLE "VirtualCard" ADD COLUMN IF NOT EXISTS "shippingStatus" TEXT`,
    `ALTER TABLE "VirtualCard" ADD COLUMN IF NOT EXISTS "shippingAddress" JSONB`,
    `CREATE TABLE IF NOT EXISTS "AuthPairing" (
      "id" TEXT NOT NULL,
      "secretHash" TEXT NOT NULL,
      "purpose" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "userId" TEXT,
      "idToken" TEXT,
      "refreshToken" TEXT,
      "expiresAt" TIMESTAMP(3) NOT NULL,
      "consumedAt" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AuthPairing_pkey" PRIMARY KEY ("id")
    )`,
    `CREATE TABLE IF NOT EXISTS "OpsConfig" (
      "id" TEXT NOT NULL,
      "payload" JSONB NOT NULL,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "OpsConfig_pkey" PRIMARY KEY ("id")
    )`,
  ]) {
    try {
      await prisma.$executeRawUnsafe(statement);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!alreadyPresent(message)) {
        logger.error(`Profile schema statement failed: ${message}`);
        throw err;
      }
    }
  }
  try {
    const profileMigration = "20261214193000_profile_photo";
    const existingProfile = await prisma.$queryRaw<Array<{ migration_name: string }>>`
      SELECT migration_name FROM "_prisma_migrations" WHERE migration_name = ${profileMigration}
    `;
    if (existingProfile.length === 0) {
      const profileSql = `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "avatarData" TEXT;\nALTER TABLE "User" ADD COLUMN IF NOT EXISTS "notificationReadAt" TIMESTAMP(3);\n`;
      const profileChecksum = createHash("sha256").update(profileSql).digest("hex");
      await prisma.$executeRaw`
        INSERT INTO "_prisma_migrations"
          (id, checksum, finished_at, migration_name, started_at, applied_steps_count)
        VALUES
          (${randomUUID()}, ${profileChecksum}, NOW(), ${profileMigration}, NOW(), 1)
      `;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (!/does not exist/i.test(message)) {
      logger.warn(`Could not record profile schema migration: ${message}`);
    }
  }
  logger.log("Account tables are present");
}
