import type {
  CryptoQuote,
  CryptoQuoteAdapter,
  CryptoQuotePair,
} from "../crypto-quotes/types.js";

/** Deterministic mock convert rates (1e8 scaled fiat per 1 crypto). */
const MOCK_RATES: Record<string, bigint> = {
  "BTC/NGN": 165_000_000_00000000n,
  "ETH/NGN": 5_500_000_00000000n,
  "USDT/NGN": 1_650_00000000n,
  "USDC/NGN": 1_650_00000000n,
  "BTC/GHS": 16_500_000_00000000n,
  "ETH/GHS": 550_000_00000000n,
  "USDT/GHS": 16_00000000n,
  "USDC/GHS": 16_00000000n,
  "BTC/KES": 13_000_000_00000000n,
  "ETH/KES": 430_000_00000000n,
  "USDT/KES": 130_00000000n,
  "USDC/KES": 130_00000000n,
  "BTC/ZAR": 1_800_000_00000000n,
  "ETH/ZAR": 60_000_00000000n,
  "USDT/ZAR": 18_00000000n,
  "USDC/ZAR": 18_00000000n,
  "BTC/UGX": 380_000_000_00000000n,
  "ETH/UGX": 12_500_000_00000000n,
  "USDT/UGX": 3_800_00000000n,
  "USDC/UGX": 3_800_00000000n,
  "BTC/RWF": 140_000_000_00000000n,
  "ETH/RWF": 4_600_000_00000000n,
  "USDT/RWF": 1_400_00000000n,
  "USDC/RWF": 1_400_00000000n,
};

export class MockCryptoQuoteAdapter implements CryptoQuoteAdapter {
  readonly provider = "mock-crypto";

  async getRate(pair: CryptoQuotePair): Promise<CryptoQuote> {
    const rateScaled = MOCK_RATES[pair];
    if (!rateScaled) {
      throw new Error(`No mock crypto rate for ${pair}`);
    }
    return {
      pair,
      rateScaled,
      provider: this.provider,
      asOf: new Date().toISOString(),
    };
  }
}
