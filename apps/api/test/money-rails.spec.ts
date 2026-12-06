import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BadRequestException } from "@nestjs/common";
import {
  assertQuoteNotExpired,
  buildConvertLegs,
  buildDepositLegs,
  buildPayoutLegs,
  isQuoteExpired,
  webhookDedupeStatus,
} from "../src/domain/money-rails";

describe("quote expiry", () => {
  it("flags past quotes as expired", () => {
    const past = new Date(Date.now() - 1_000);
    assert.equal(isQuoteExpired(past), true);
    assert.throws(() => assertQuoteNotExpired(past), BadRequestException);
  });

  it("allows future quotes", () => {
    const future = new Date(Date.now() + 20_000);
    assert.equal(isQuoteExpired(future), false);
    assert.doesNotThrow(() => assertQuoteNotExpired(future));
  });
});

describe("webhook idempotency", () => {
  it("marks existing provider events as duplicates", () => {
    assert.deepEqual(webhookDedupeStatus({ id: "wh_1" }), {
      duplicate: true,
      existingId: "wh_1",
    });
  });

  it("allows first-seen events", () => {
    assert.deepEqual(webhookDedupeStatus(null), { duplicate: false });
  });
});

describe("ledger invariants — deposit", () => {
  it("balances clearing vs user liability", () => {
    const lines = buildDepositLegs({
      clearingAccountId: "clr",
      userLiabilityAccountId: "usr",
      amountMinor: 50_000n,
      assetCode: "NGN",
    });
    const sum = lines.reduce((a, l) => a + l.amountMinor, 0n);
    assert.equal(sum, 0n);
  });
});

describe("ledger invariants — payout", () => {
  it("balances amount and optional fee", () => {
    const lines = buildPayoutLegs({
      clearingAccountId: "clr",
      userLiabilityAccountId: "usr",
      feeRevenueAccountId: "fee",
      amountMinor: 10_000n,
      feeMinor: 100n,
      assetCode: "GHS",
    });
    const sum = lines.reduce((a, l) => a + l.amountMinor, 0n);
    assert.equal(sum, 0n);
    assert.equal(lines.length, 3);
  });

  it("rejects non-positive payout", () => {
    assert.throws(
      () =>
        buildPayoutLegs({
          clearingAccountId: "clr",
          userLiabilityAccountId: "usr",
          feeRevenueAccountId: "fee",
          amountMinor: 0n,
          feeMinor: 0n,
          assetCode: "NGN",
        }),
      BadRequestException,
    );
  });
});

describe("ledger invariants — convert", () => {
  it("balances each asset book on sell crypto→fiat", () => {
    const lines = buildConvertLegs({
      side: "sell",
      fromAmountMinor: 1_000_000n,
      toAmountMinor: 1_650_0000n,
      fromAsset: "USDT",
      toAsset: "NGN",
      userFromAccountId: "u-usdt",
      userToAccountId: "u-ngn",
      houseFromAccountId: "h-usdt",
      houseToAccountId: "h-ngn",
    });
    const sum = lines.reduce((a, l) => a + l.amountMinor, 0n);
    assert.equal(sum, 0n);
    const usdt = lines
      .filter((l) => l.assetCode === "USDT")
      .reduce((a, l) => a + l.amountMinor, 0n);
    const ngn = lines
      .filter((l) => l.assetCode === "NGN")
      .reduce((a, l) => a + l.amountMinor, 0n);
    assert.equal(usdt, 0n);
    assert.equal(ngn, 0n);
  });

  it("balances buy fiat→crypto", () => {
    const lines = buildConvertLegs({
      side: "buy",
      fromAmountMinor: 16_500_00n,
      toAmountMinor: 1_000_000n,
      fromAsset: "GHS",
      toAsset: "USDC",
      userFromAccountId: "u-ghs",
      userToAccountId: "u-usdc",
      houseFromAccountId: "h-ghs",
      houseToAccountId: "h-usdc",
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
  });

  it("balances NGN↔GHS fiat FX sell", () => {
    const lines = buildConvertLegs({
      side: "sell",
      fromAmountMinor: 10_312_50n, // 103.125 NGN
      toAmountMinor: 100_00n, // 100.00 GHS
      fromAsset: "NGN",
      toAsset: "GHS",
      userFromAccountId: "u-ngn",
      userToAccountId: "u-ghs",
      houseFromAccountId: "h-ngn",
      houseToAccountId: "h-ghs",
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
    const ngn = lines
      .filter((l) => l.assetCode === "NGN")
      .reduce((a, l) => a + l.amountMinor, 0n);
    const ghs = lines
      .filter((l) => l.assetCode === "GHS")
      .reduce((a, l) => a + l.amountMinor, 0n);
    assert.equal(ngn, 0n);
    assert.equal(ghs, 0n);
  });
});
