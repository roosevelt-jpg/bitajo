import { createHmac } from "node:crypto";
import { BadRequestException } from "@nestjs/common";
import type { AssetCode } from "@bitajo/shared";

/** Quote expiry — pure; used by convert + tests */
export function assertQuoteNotExpired(expiresAt: Date, now = new Date()) {
  if (expiresAt.getTime() <= now.getTime()) {
    throw new BadRequestException("Quote expired");
  }
}

export function isQuoteExpired(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

/**
 * Build balanced double-entry legs for a fiat deposit credit.
 * Convention: debit +, credit − ; Σ amountMinor == 0 (per call, single asset).
 */
export function buildDepositLegs(input: {
  clearingAccountId: string;
  userLiabilityAccountId: string;
  amountMinor: bigint;
  assetCode: AssetCode;
}) {
  if (input.amountMinor <= 0n) {
    throw new BadRequestException("Deposit amount must be positive");
  }
  const lines = [
    {
      ledgerAccountId: input.clearingAccountId,
      amountMinor: input.amountMinor,
      assetCode: input.assetCode,
    },
    {
      ledgerAccountId: input.userLiabilityAccountId,
      amountMinor: -input.amountMinor,
      assetCode: input.assetCode,
    },
  ];
  assertLinesBalanced(lines);
  return lines;
}

/** Fiat payout / withdraw legs (user liability ↓, clearing ↓). */
export function buildPayoutLegs(input: {
  clearingAccountId: string;
  userLiabilityAccountId: string;
  amountMinor: bigint;
  feeMinor: bigint;
  feeRevenueAccountId: string;
  assetCode: AssetCode;
}) {
  if (input.amountMinor <= 0n) {
    throw new BadRequestException("Payout amount must be positive");
  }
  if (input.feeMinor < 0n) {
    throw new BadRequestException("Fee cannot be negative");
  }
  const lines = [
    {
      ledgerAccountId: input.userLiabilityAccountId,
      amountMinor: input.amountMinor + input.feeMinor,
      assetCode: input.assetCode,
    },
    {
      ledgerAccountId: input.clearingAccountId,
      amountMinor: -(input.amountMinor),
      assetCode: input.assetCode,
    },
  ];
  if (input.feeMinor > 0n) {
    lines.push({
      ledgerAccountId: input.feeRevenueAccountId,
      amountMinor: -input.feeMinor,
      assetCode: input.assetCode,
    });
  }
  assertLinesBalanced(lines);
  return lines;
}

/**
 * Convert legs — each asset book balances; total Σ == 0.
 * side=sell: user pays fromAsset (crypto), receives toAsset (fiat)
 * side=buy: user pays fromAsset (fiat), receives toAsset (crypto)
 */
export function buildConvertLegs(input: {
  side: "buy" | "sell";
  fromAmountMinor: bigint;
  toAmountMinor: bigint;
  fromAsset: AssetCode;
  toAsset: AssetCode;
  userFromAccountId: string;
  userToAccountId: string;
  houseFromAccountId: string;
  houseToAccountId: string;
  /** Optional FX/convert fee skimmed from the receive (to) asset. */
  feeMinor?: bigint;
  feeRevenueAccountId?: string;
}) {
  if (input.fromAmountMinor <= 0n || input.toAmountMinor <= 0n) {
    throw new BadRequestException("Convert amounts must be positive");
  }
  const feeMinor = input.feeMinor ?? 0n;
  if (feeMinor < 0n) throw new BadRequestException("Fee cannot be negative");
  if (feeMinor > 0n && !input.feeRevenueAccountId) {
    throw new BadRequestException("Fee revenue account required");
  }
  const userReceives = input.toAmountMinor - feeMinor;
  if (userReceives <= 0n) {
    throw new BadRequestException("Amount too small after convert fee");
  }
  // User loses fromAsset, gains toAsset (net of fee); house mirrors; fee → revenue.
  const lines = [
    {
      ledgerAccountId: input.userFromAccountId,
      amountMinor: input.fromAmountMinor,
      assetCode: input.fromAsset,
    },
    {
      ledgerAccountId: input.houseFromAccountId,
      amountMinor: -input.fromAmountMinor,
      assetCode: input.fromAsset,
    },
    {
      ledgerAccountId: input.houseToAccountId,
      amountMinor: input.toAmountMinor,
      assetCode: input.toAsset,
    },
    {
      ledgerAccountId: input.userToAccountId,
      amountMinor: -userReceives,
      assetCode: input.toAsset,
    },
  ];
  if (feeMinor > 0n && input.feeRevenueAccountId) {
    lines.push({
      ledgerAccountId: input.feeRevenueAccountId,
      amountMinor: -feeMinor,
      assetCode: input.toAsset,
    });
  }
  assertLinesBalanced(lines);
  assertAssetBooksBalanced(lines);
  return lines;
}

export function assertLinesBalanced(lines: { amountMinor: bigint }[]) {
  if (lines.length < 2) {
    throw new BadRequestException("Journal requires at least 2 lines");
  }
  const sum = lines.reduce((acc, l) => acc + l.amountMinor, 0n);
  if (sum !== 0n) {
    throw new BadRequestException(`Unbalanced journal: sum=${sum.toString()}`);
  }
}

export function assertAssetBooksBalanced(
  lines: { amountMinor: bigint; assetCode: AssetCode }[],
) {
  const byAsset = new Map<AssetCode, bigint>();
  for (const l of lines) {
    byAsset.set(l.assetCode, (byAsset.get(l.assetCode) ?? 0n) + l.amountMinor);
  }
  for (const [asset, sum] of byAsset) {
    if (sum !== 0n) {
      throw new BadRequestException(
        `Unbalanced ${asset} book: sum=${sum.toString()}`,
      );
    }
  }
}

/** Webhook idempotency decision — pure */
export function webhookDedupeStatus(existing: { id: string } | null): {
  duplicate: boolean;
  existingId?: string;
} {
  if (existing) return { duplicate: true, existingId: existing.id };
  return { duplicate: false };
}

/** Idempotency decision for any unique-key resource */
export function resourceDedupeStatus(existing: { id: string } | null): {
  duplicate: boolean;
  existingId?: string;
} {
  return webhookDedupeStatus(existing);
}

/** USD inbound credit — clearing ↑, user USD liability ↑ */
export function buildUsdDepositLegs(input: {
  clearingAccountId: string;
  userLiabilityAccountId: string;
  amountMinor: bigint;
}) {
  return buildDepositLegs({
    clearingAccountId: input.clearingAccountId,
    userLiabilityAccountId: input.userLiabilityAccountId,
    amountMinor: input.amountMinor,
    assetCode: "USD",
  });
}

/**
 * Gift-card sell settlement to home fiat.
 * Clearing ↑, user home-fiat liability ↑ (credit).
 */
export function buildGiftCardSettlementLegs(input: {
  clearingAccountId: string;
  userLiabilityAccountId: string;
  amountMinor: bigint;
  assetCode: "NGN" | "GHS";
}) {
  return buildDepositLegs({
    ...input,
    assetCode: input.assetCode,
  });
}

/** Gift-card buy — debit user wallet (USD or home fiat) into clearing. */
export function buildGiftCardPurchaseLegs(input: {
  clearingAccountId: string;
  userLiabilityAccountId: string;
  amountMinor: bigint;
  assetCode: AssetCode;
}) {
  if (input.amountMinor <= 0n) {
    throw new BadRequestException("Purchase amount must be positive");
  }
  const lines = [
    {
      ledgerAccountId: input.userLiabilityAccountId,
      amountMinor: input.amountMinor,
      assetCode: input.assetCode,
    },
    {
      ledgerAccountId: input.clearingAccountId,
      amountMinor: -input.amountMinor,
      assetCode: input.assetCode,
    },
  ];
  assertLinesBalanced(lines);
  return lines;
}

/** Internal user-to-user transfer (same asset). */
export function buildInternalTransferLegs(input: {
  fromLiabilityAccountId: string;
  toLiabilityAccountId: string;
  amountMinor: bigint;
  assetCode: AssetCode;
}) {
  return buildCheckoutLegs({
    payerLiabilityAccountId: input.fromLiabilityAccountId,
    merchantLiabilityAccountId: input.toLiabilityAccountId,
    amountMinor: input.amountMinor,
    assetCode: input.assetCode,
  });
}

/** Bill payment — user liability ↓, clearing ↓ (same shape as payout w/ optional fee) */
export function buildBillPaymentLegs(input: {
  clearingAccountId: string;
  userLiabilityAccountId: string;
  feeRevenueAccountId: string;
  amountMinor: bigint;
  feeMinor: bigint;
  assetCode: "NGN" | "GHS";
}) {
  return buildPayoutLegs(input);
}

/**
 * Card top-up from user USD liability → card clearing.
 * User USD ↓, card/USD clearing ↓ (funds leave spendable wallet onto card float).
 */
export function buildCardTopUpLegs(input: {
  userLiabilityAccountId: string;
  cardClearingAccountId: string;
  amountMinor: bigint;
}) {
  if (input.amountMinor <= 0n) {
    throw new BadRequestException("Card top-up amount must be positive");
  }
  const lines = [
    {
      ledgerAccountId: input.userLiabilityAccountId,
      amountMinor: input.amountMinor,
      assetCode: "USD" as AssetCode,
    },
    {
      ledgerAccountId: input.cardClearingAccountId,
      amountMinor: -input.amountMinor,
      assetCode: "USD" as AssetCode,
    },
  ];
  assertLinesBalanced(lines);
  return lines;
}

/** Map mock fraud score → queue disposition (mirrors partner mock) */
export function giftCardFraudDisposition(riskScore: number): {
  decision: "auto_approve" | "manual_review" | "reject";
  status: "APPROVED" | "FRAUD_REVIEW" | "REJECTED";
} {
  if (riskScore >= 85) return { decision: "reject", status: "REJECTED" };
  if (riskScore >= 50) return { decision: "manual_review", status: "FRAUD_REVIEW" };
  return { decision: "auto_approve", status: "APPROVED" };
}

/**
 * Auto-savings lock: move from spendable liability → savings hold liability.
 * Same asset book; Σ == 0. Wallet projection: available ↓, held ↑.
 */
export function buildSavingsLockLegs(input: {
  userLiabilityAccountId: string;
  savingsHoldAccountId: string;
  amountMinor: bigint;
  assetCode: AssetCode;
}) {
  if (input.amountMinor <= 0n) {
    throw new BadRequestException("Savings amount must be positive");
  }
  const lines = [
    {
      ledgerAccountId: input.userLiabilityAccountId,
      amountMinor: input.amountMinor,
      assetCode: input.assetCode,
    },
    {
      ledgerAccountId: input.savingsHoldAccountId,
      amountMinor: -input.amountMinor,
      assetCode: input.assetCode,
    },
  ];
  assertLinesBalanced(lines);
  return lines;
}

/** Unlock savings hold back to spendable */
export function buildSavingsUnlockLegs(input: {
  userLiabilityAccountId: string;
  savingsHoldAccountId: string;
  amountMinor: bigint;
  assetCode: AssetCode;
}) {
  if (input.amountMinor <= 0n) {
    throw new BadRequestException("Unlock amount must be positive");
  }
  const lines = [
    {
      ledgerAccountId: input.savingsHoldAccountId,
      amountMinor: input.amountMinor,
      assetCode: input.assetCode,
    },
    {
      ledgerAccountId: input.userLiabilityAccountId,
      amountMinor: -input.amountMinor,
      assetCode: input.assetCode,
    },
  ];
  assertLinesBalanced(lines);
  return lines;
}

/**
 * Merchant checkout: payer liability ↓, merchant liability ↑ (internal transfer).
 */
export function buildCheckoutLegs(input: {
  payerLiabilityAccountId: string;
  merchantLiabilityAccountId: string;
  amountMinor: bigint;
  assetCode: AssetCode;
}) {
  if (input.amountMinor <= 0n) {
    throw new BadRequestException("Checkout amount must be positive");
  }
  const lines = [
    {
      ledgerAccountId: input.payerLiabilityAccountId,
      amountMinor: input.amountMinor,
      assetCode: input.assetCode,
    },
    {
      ledgerAccountId: input.merchantLiabilityAccountId,
      amountMinor: -input.amountMinor,
      assetCode: input.assetCode,
    },
  ];
  assertLinesBalanced(lines);
  return lines;
}

/** Next run time for savings schedule (pure) */
export function nextSavingsRunAt(
  interval: "daily" | "weekly" | "monthly",
  from = new Date(),
): Date {
  const d = new Date(from.getTime());
  if (interval === "daily") {
    d.setUTCDate(d.getUTCDate() + 1);
  } else if (interval === "weekly") {
    d.setUTCDate(d.getUTCDate() + 7);
  } else {
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return d;
}

/** Sign outbound B2B webhook body (HMAC-SHA256 hex) */
export function signOutboundWebhook(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyOutboundWebhook(
  rawBody: string,
  secret: string,
  signatureHeader: string,
): boolean {
  const expected = signOutboundWebhook(rawBody, secret);
  const provided = signatureHeader.replace(/^sha256=/, "");
  return expected === provided;
}
