import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isFxQuotedPair,
  isUsdLocalPair,
  usdLocalHomeFiat,
} from "@bitajo/shared";
import { MockFxRateAdapter, rateScaledFromUsdTable } from "@bitajo/partners";

describe("USD to local cash-out", () => {
  it("recognizes USD local pairs for each home currency", () => {
    assert.equal(isUsdLocalPair("USD/GHS"), true);
    assert.equal(isUsdLocalPair("USD/NGN"), true);
    assert.equal(isFxQuotedPair("USD/GHS"), true);
    assert.equal(isFxQuotedPair("USDT/GHS"), false);
    assert.equal(usdLocalHomeFiat("GHS/USD"), "GHS");
    assert.equal(usdLocalHomeFiat("USD/NGN"), "NGN");
  });

  it("prices one dollar in cedis and naira from the USD book", async () => {
    const fx = new MockFxRateAdapter();
    const ghs = await fx.getRate("USD/GHS");
    const ngn = await fx.getRate("USD/NGN");
    assert.equal(ghs.rateScaled, 1_600_000_000n);
    assert.equal(ngn.rateScaled, 165_000_000_000n);
    const table = await fx.getUsdRates();
    assert.equal(table.rates.EUR, 0.92);
    assert.ok(rateScaledFromUsdTable("NGN/USD", table.rates) > 0n);
  });

  it("converts a dollar sale into local minor units", async () => {
    const fx = new MockFxRateAdapter();
    const { rateScaled } = await fx.getRate("USD/GHS");
    const fromAmountMinor = 10_00n; // $10.00
    const toAmountMinor = (fromAmountMinor * rateScaled) / 100_000_000n;
    assert.equal(toAmountMinor, 160_00n); // GH₵160.00
  });
});
