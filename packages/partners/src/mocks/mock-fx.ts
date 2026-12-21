import type { FxPair, FxRateAdapter, FxRateQuote, UsdRateTable } from "../fx/types.js";
import { rateScaledFromUsdTable } from "../fx/types.js";

/**
 * Mock FX books for tests. USD notionals follow the mock USDT books
 * (1650 NGN / 16 GHS). Other invoice currencies are test fixtures only.
 */
const MOCK_USD_RATES: Record<string, number> = {
  USD: 1,
  NGN: 1650,
  GHS: 16,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.36,
  AUD: 1.52,
  AED: 3.67,
  KES: 129,
  ZAR: 18.2,
  JPY: 149,
  INR: 83.4,
};

export class MockFxRateAdapter implements FxRateAdapter {
  readonly provider = "mock-fx";

  async getRate(pair: FxPair): Promise<FxRateQuote> {
    return {
      pair,
      rateScaled: rateScaledFromUsdTable(pair, MOCK_USD_RATES),
      provider: this.provider,
      asOf: new Date().toISOString(),
    };
  }

  async getUsdRates(): Promise<UsdRateTable> {
    return {
      base: "USD",
      rates: { ...MOCK_USD_RATES },
      provider: this.provider,
      asOf: new Date().toISOString(),
    };
  }
}
