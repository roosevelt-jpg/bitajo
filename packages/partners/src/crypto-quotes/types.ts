import type { CryptoConvertPair, ExpansionConvertPair } from "@bitajo/shared";

export type CryptoQuotePair = CryptoConvertPair | ExpansionConvertPair;

export interface CryptoQuote {
  pair: CryptoQuotePair;
  /** Fiat major units per 1 crypto major unit, scaled by 1e8 */
  rateScaled: bigint;
  provider: string;
  asOf: string;
}

export interface CryptoQuoteAdapter {
  readonly provider: string;
  getRate(pair: CryptoQuotePair): Promise<CryptoQuote>;
}
