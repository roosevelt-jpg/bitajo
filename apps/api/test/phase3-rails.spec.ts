import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BadRequestException } from "@nestjs/common";
import {
  buildCheckoutLegs,
  buildSavingsLockLegs,
  buildSavingsUnlockLegs,
  nextSavingsRunAt,
  signOutboundWebhook,
  verifyOutboundWebhook,
} from "../src/domain/money-rails";

describe("Phase 3 — savings ledger", () => {
  it("locks available into hold balanced", () => {
    const lines = buildSavingsLockLegs({
      userLiabilityAccountId: "u",
      savingsHoldAccountId: "s",
      amountMinor: 25_00n,
      assetCode: "USD",
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
  });

  it("unlocks hold back to available", () => {
    const lines = buildSavingsUnlockLegs({
      userLiabilityAccountId: "u",
      savingsHoldAccountId: "s",
      amountMinor: 10_00n,
      assetCode: "BTC",
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
  });

  it("rejects zero savings lock", () => {
    assert.throws(
      () =>
        buildSavingsLockLegs({
          userLiabilityAccountId: "u",
          savingsHoldAccountId: "s",
          amountMinor: 0n,
          assetCode: "USD",
        }),
      BadRequestException,
    );
  });

  it("computes next run for intervals", () => {
    const from = new Date("2026-12-05T12:00:00.000Z");
    const daily = nextSavingsRunAt("daily", from);
    const weekly = nextSavingsRunAt("weekly", from);
    const monthly = nextSavingsRunAt("monthly", from);
    assert.equal(daily.toISOString(), "2026-12-06T12:00:00.000Z");
    assert.equal(weekly.toISOString(), "2026-12-12T12:00:00.000Z");
    assert.equal(monthly.getUTCMonth(), 0); // January
    assert.equal(monthly.getUTCFullYear(), 2027);
  });
});

describe("Phase 3 — checkout ledger", () => {
  it("transfers payer → merchant balanced", () => {
    const lines = buildCheckoutLegs({
      payerLiabilityAccountId: "payer",
      merchantLiabilityAccountId: "merchant",
      amountMinor: 5_000_00n,
      assetCode: "NGN",
    });
    assert.equal(
      lines.reduce((a, l) => a + l.amountMinor, 0n),
      0n,
    );
  });
});

describe("Phase 3 — outbound webhook signatures", () => {
  it("signs and verifies HMAC", () => {
    const body = JSON.stringify({ event: "payout.settled", id: "po_1" });
    const sig = signOutboundWebhook(body, "whsec_test");
    assert.equal(verifyOutboundWebhook(body, "whsec_test", sig), true);
    assert.equal(verifyOutboundWebhook(body, "whsec_test", `sha256=${sig}`), true);
    assert.equal(verifyOutboundWebhook(body, "wrong", sig), false);
  });
});
