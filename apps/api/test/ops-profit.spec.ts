import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyRateSpread,
  fxSpreadForPair,
  normalizeFxRows,
} from "../src/ops/ops-config-store";

describe("ops profit caps", () => {
  it("clamps an FX spread to the published cap", () => {
    const rows = normalizeFxRows(
      [{ pair: "USD / NGN", buy: 1611, sell: 1590, buySpreadPct: 4, sellSpreadPct: 4, maxSpreadPct: 2.5 }],
      [{ pair: "USD / NGN", buy: 1611, sell: 1590, buySpreadPct: 0.8, sellSpreadPct: 0.9, maxSpreadPct: 2.5 }],
    );
    assert.equal(fxSpreadForPair("USD/NGN", "buy", { fx: rows }), 2.5);
  });

  it("worsens the customer rate by the spread", () => {
    assert.equal(applyRateSpread(10_000n, 1, "buy"), 10_100n);
    assert.equal(applyRateSpread(10_000n, 1, "sell"), 9_900n);
  });
});
