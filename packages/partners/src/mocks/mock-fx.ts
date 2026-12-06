import type { FxPair, FxRateAdapter, FxRateQuote } from "../fx/types.js";

/**
 * Mock NGN↔GHS FX — derived from Bitajo mock USDT books (1650 NGN / 16 GHS per USDT)
 * ⇒ 1 GHS ≈ 103.125 NGN; 1 NGN ≈ 0.009697 GHS.
 */
const MOCK_RATES: Record<FxPair, bigint> = {
  "GHS/NGN": 10_312_500_000n, // 103.125 NGN per GHS * 1e8
  "NGN/GHS": 969_697n, // ≈ 0.00969697 GHS per NGN * 1e8
};

export class MockFxRateAdapter implements FxRateAdapter {
  readonly provider = "mock-fx";

  async getRate(pair: FxPair): Promise<FxRateQuote> {
    const rateScaled = MOCK_RATES[pair];
    if (!rateScaled) {
      throw new Error(`Unsupported FX pair: ${pair}`);
    }
    return {
      pair,
      rateScaled,
      provider: this.provider,
      asOf: new Date().toISOString(),
    };
  }
}
