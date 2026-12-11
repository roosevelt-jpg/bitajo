import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyGiftCardBuyMargin,
  applyGiftCardSellMargin,
  normalizeGiftCardMargins,
} from "./ops-config-store";

describe("gift card margins", () => {
  it("fail-closes invalid inputs to defaults", () => {
    const m = normalizeGiftCardMargins({
      sellMarkupPct: Number.NaN,
      sellFixedFeeMinor: -5,
      buyMarkupPct: undefined as unknown as number,
    });
    assert.equal(m.sellMarkupPct, 3);
    assert.equal(m.sellFixedFeeMinor, 0);
    assert.equal(m.buyMarkupPct, 2);
  });

  it("applies sell % and fixed fee", () => {
    const out = applyGiftCardSellMargin(100_000n, {
      sellMarkupPct: 3,
      sellFixedFeeMinor: 1000,
      buyMarkupPct: 2,
    });
    // 100000 - 3% = 97000 - 1000 = 96000
    assert.equal(out, 96_000n);
  });

  it("applies buy markup", () => {
    const out = applyGiftCardBuyMargin(2500n, {
      sellMarkupPct: 3,
      sellFixedFeeMinor: 0,
      buyMarkupPct: 2,
    });
    assert.equal(out, 2550n);
  });
});
