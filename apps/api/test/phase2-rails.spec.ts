import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BadRequestException } from "@nestjs/common";
import {
  buildBillPaymentLegs,
  buildCardTopUpLegs,
  buildGiftCardSettlementLegs,
  buildUsdDepositLegs,
  giftCardFraudDisposition,
  resourceDedupeStatus,
} from "../src/domain/money-rails";
import {
  mockGiftCardFraudDecision,
  mockGiftCardRiskScore,
} from "@bitajo/partners";

describe("Phase 2 — USD deposit ledger", () => {
  it("balances USD clearing vs user liability", () => {
    const lines = buildUsdDepositLegs({
      clearingAccountId: "clr-usd",
      userLiabilityAccountId: "usr-usd",
      amountMinor: 250_00n,
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
    assert.equal(lines.every((l) => l.assetCode === "USD"), true);
  });

  it("rejects non-positive USD credit", () => {
    assert.throws(
      () =>
        buildUsdDepositLegs({
          clearingAccountId: "clr",
          userLiabilityAccountId: "usr",
          amountMinor: 0n,
        }),
      BadRequestException,
    );
  });
});

describe("Phase 2 — gift-card settlement + fraud hooks", () => {
  it("settles balanced NGN credit", () => {
    const lines = buildGiftCardSettlementLegs({
      clearingAccountId: "clr",
      userLiabilityAccountId: "usr",
      amountMinor: 165_000_00n,
      assetCode: "NGN",
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
  });

  it("settles balanced GHS credit", () => {
    const lines = buildGiftCardSettlementLegs({
      clearingAccountId: "clr",
      userLiabilityAccountId: "usr",
      amountMinor: 1_550_00n,
      assetCode: "GHS",
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
  });

  it("maps risk scores to fraud queue dispositions", () => {
    assert.deepEqual(giftCardFraudDisposition(18), {
      decision: "auto_approve",
      status: "APPROVED",
    });
    assert.deepEqual(giftCardFraudDisposition(60), {
      decision: "manual_review",
      status: "FRAUD_REVIEW",
    });
    assert.deepEqual(giftCardFraudDisposition(95), {
      decision: "reject",
      status: "REJECTED",
    });
  });

  it("mock scorer escalates fraud-like codes", () => {
    assert.equal(mockGiftCardFraudDecision(mockGiftCardRiskScore("fraud-xyz")), "reject");
    assert.equal(mockGiftCardFraudDecision(mockGiftCardRiskScore("review-me")), "manual_review");
    assert.equal(
      mockGiftCardFraudDecision(mockGiftCardRiskScore("AMZN-GOOD-CODE-12345")),
      "auto_approve",
    );
  });
});

describe("Phase 2 — bill payment ledger", () => {
  it("balances bill debit with optional fee", () => {
    const lines = buildBillPaymentLegs({
      clearingAccountId: "clr",
      userLiabilityAccountId: "usr",
      feeRevenueAccountId: "fee",
      amountMinor: 5_000_00n,
      feeMinor: 50_00n,
      assetCode: "NGN",
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
  });
});

describe("Phase 2 — card top-up ledger", () => {
  it("moves USD from user liability to card clearing", () => {
    const lines = buildCardTopUpLegs({
      userLiabilityAccountId: "usr-usd",
      cardClearingAccountId: "card-clr",
      amountMinor: 100_00n,
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
    assert.equal(lines[0]!.amountMinor, 100_00n);
    assert.equal(lines[1]!.amountMinor, -100_00n);
  });

  it("rejects zero top-up", () => {
    assert.throws(
      () =>
        buildCardTopUpLegs({
          userLiabilityAccountId: "u",
          cardClearingAccountId: "c",
          amountMinor: 0n,
        }),
      BadRequestException,
    );
  });
});

describe("Phase 2 — idempotency helpers", () => {
  it("dedupes existing gift-card / bill / top-up keys", () => {
    assert.deepEqual(resourceDedupeStatus({ id: "ord_1" }), {
      duplicate: true,
      existingId: "ord_1",
    });
    assert.deepEqual(resourceDedupeStatus(null), { duplicate: false });
  });
});
