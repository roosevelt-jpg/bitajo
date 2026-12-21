/** FX rate quote for a convert pair (rateScaled uses 1e8, same as crypto convert). */
export type FxPair =
  | "NGN/GHS"
  | "GHS/NGN"
  | "USD/NGN"
  | "USD/GHS"
  | "NGN/USD"
  | "GHS/USD";

export interface FxRateQuote {
  pair: FxPair;
  /** Quote units per 1 base unit, scaled by 1e8 (minor-agnostic major→major). */
  rateScaled: bigint;
  /** Adapter identity for audit / ops */
  provider: string;
  /** ISO timestamp when this rate was observed */
  asOf: string;
}

/** Units of each currency per 1 USD. Used to price an invoice in the client's currency. */
export interface UsdRateTable {
  base: "USD";
  rates: Record<string, number>;
  asOf: string;
  provider: string;
}

export interface FxRateAdapter {
  readonly provider: string;
  getRate(pair: FxPair): Promise<FxRateQuote>;
  getUsdRates(): Promise<UsdRateTable>;
}

const SCALE = 100_000_000;

/** Cross a USD-quoted table into the scaled convert rate for `pair`. */
export function rateScaledFromUsdTable(
  pair: FxPair,
  rates: Record<string, number>,
): bigint {
  const ngn = rates.NGN;
  const ghs = rates.GHS;
  const usd = rates.USD && rates.USD > 0 ? rates.USD : 1;
  let major = 0;
  if (pair === "GHS/NGN") major = ngn && ghs ? ngn / ghs : 0;
  else if (pair === "NGN/GHS") major = ngn && ghs ? ghs / ngn : 0;
  else if (pair === "USD/NGN") major = ngn ? ngn / usd : 0;
  else if (pair === "USD/GHS") major = ghs ? ghs / usd : 0;
  else if (pair === "NGN/USD") major = ngn ? usd / ngn : 0;
  else if (pair === "GHS/USD") major = ghs ? usd / ghs : 0;
  const rateScaled = BigInt(Math.round(major * SCALE));
  if (rateScaled <= 0n) {
    throw new Error(`FX feed missing a positive rate for ${pair}`);
  }
  return rateScaled;
}
