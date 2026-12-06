import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FIAT_FX_PAIRS,
  FOREIGN_FIAT,
  HOME_FIAT,
  isFiatFxPair,
  foreignFiatFor,
} from "@bitajo/shared";
import { MockFxRateAdapter } from "@bitajo/partners";

describe("NGN↔GHS cross-hold helpers", () => {
  it("maps foreign fiat opposite of home", () => {
    assert.equal(HOME_FIAT.NG, "NGN");
    assert.equal(FOREIGN_FIAT.NG, "GHS");
    assert.equal(foreignFiatFor("GH"), "NGN");
  });

  it("recognizes fiat FX pairs", () => {
    assert.deepEqual([...FIAT_FX_PAIRS], ["NGN/GHS", "GHS/NGN"]);
    assert.equal(isFiatFxPair("NGN/GHS"), true);
    assert.equal(isFiatFxPair("USDT/NGN"), false);
  });
});

describe("mock FX rates", () => {
  it("returns positive scaled rates for both directions", async () => {
    const fx = new MockFxRateAdapter();
    const ngnGhs = await fx.getRate("NGN/GHS");
    const ghsNgn = await fx.getRate("GHS/NGN");
    assert.equal(fx.provider, "mock-fx");
    assert.ok(ngnGhs.rateScaled > 0n);
    assert.ok(ghsNgn.rateScaled > 0n);
    // Round-trip sanity: product ≈ 1e16 (1e8 * 1e8)
    const product = ngnGhs.rateScaled * ghsNgn.rateScaled;
    const target = 10_000_000_000_000_000n; // 1e16
    const drift = product > target ? product - target : target - product;
    assert.ok(drift < target / 1000n, `rate product drift too high: ${drift}`);
  });

  it("prices sell NGN→GHS with mock rate", async () => {
    const fx = new MockFxRateAdapter();
    const { rateScaled } = await fx.getRate("NGN/GHS");
    const fromAmountMinor = 10_000_00n; // 10,000.00 NGN
    const toAmountMinor = (fromAmountMinor * rateScaled) / 100_000_000n;
    assert.ok(toAmountMinor > 0n);
    // ~97 GHS for 10k NGN at ~0.0097
    assert.ok(toAmountMinor > 90_00n && toAmountMinor < 110_00n);
  });
});
