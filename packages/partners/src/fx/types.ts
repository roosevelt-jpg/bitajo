/** FX rate quote for a convert pair (rateScaled uses 1e8, same as crypto convert). */
export type FxPair = "NGN/GHS" | "GHS/NGN";

export interface FxRateQuote {
  pair: FxPair;
  /** Quote units per 1 base unit, scaled by 1e8 (minor-agnostic major→major). */
  rateScaled: bigint;
  /** Adapter identity for audit / ops */
  provider: string;
  /** ISO timestamp when this rate was observed */
  asOf: string;
}

export interface FxRateAdapter {
  readonly provider: string;
  getRate(pair: FxPair): Promise<FxRateQuote>;
}
