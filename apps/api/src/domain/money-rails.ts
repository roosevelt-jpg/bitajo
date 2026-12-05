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
}) {
  if (input.fromAmountMinor <= 0n || input.toAmountMinor <= 0n) {
    throw new BadRequestException("Convert amounts must be positive");
  }
  // User loses fromAsset, gains toAsset; house mirrors.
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
      amountMinor: -input.toAmountMinor,
      assetCode: input.toAsset,
    },
  ];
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
