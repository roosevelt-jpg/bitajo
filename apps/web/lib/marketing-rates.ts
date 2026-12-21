import {
  defaultRatesDisplay,
  type RatesDisplayConfig,
} from "@/lib/cms/pricing-types";

/** CoinGecko ids for marketing mid-market quotes (no API key required). */
export const COINGECKO_IDS: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  USDT: "tether",
  USDC: "usd-coin",
  SOL: "solana",
  BNB: "binancecoin",
  TRX: "tron",
};

export type MarketingAssetRate = {
  symbol: string;
  priceUsd: number;
  priceNgn: number;
  changePct: number;
  buyNgn?: number;
  sellNgn?: number;
  buySpreadPct?: number;
  sellSpreadPct?: number;
};

export type CorridorQuote = {
  code: string;
  country: string;
  countryCode?: string;
  label: string;
  symbol: string;
  enabled: boolean;
  usdMid: number;
  usdBuy: number;
  usdSell: number;
};

export type MarketingRatesPayload = {
  source: "live" | "coingecko" | "unavailable";
  updatedAt: string;
  usdNgn: number;
  usdGhs: number;
  usdNgnBuy?: number;
  usdNgnSell?: number;
  usdGhsBuy?: number;
  usdGhsSell?: number;
  pricingUpdatedAt?: string;
  display: RatesDisplayConfig;
  corridors: CorridorQuote[];
  assets: MarketingAssetRate[];
  message?: string;
};

export function ratesAreLive(rates: MarketingRatesPayload): boolean {
  return (rates.source === "live" || rates.source === "coingecko") && rates.assets.length > 0;
}

/** Empty payload — never invent sample prices. */
export function unavailableMarketingRates(
  message = "Live rates unavailable",
): MarketingRatesPayload {
  const display = defaultRatesDisplay();
  return {
    source: "unavailable",
    updatedAt: new Date().toISOString(),
    usdNgn: 0,
    usdGhs: 0,
    display: {
      ...display,
      extraFxPerUsd: {},
    },
    corridors: [],
    assets: [],
    message,
  };
}

export function fmtFiat(
  currency: string,
  n: number,
  display?: RatesDisplayConfig | null,
  corridors?: CorridorQuote[] | null,
) {
  if (!Number.isFinite(n) || n <= 0) return "—";
  const fromCorridor = corridors?.find((c) => c.code === currency)?.symbol;
  const symbols = display?.currencySymbols ?? defaultRatesDisplay().currencySymbols;
  const rawPrefix = fromCorridor ?? symbols[currency] ?? `${currency} `;
  // Arabic currency marks reverse in LTR rows and clip. Use the ISO code instead.
  const prefix = /[\u0590-\u08FF]/.test(rawPrefix) ? `${currency} ` : rawPrefix;
  const digits = currency === "USD" && n < 2 ? 4 : 2;
  return `${prefix}${n.toLocaleString("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: Math.min(2, digits),
  })}`;
}

export function fmtNgn(n: number, display?: RatesDisplayConfig | null) {
  return fmtFiat("NGN", n, display);
}

export function fmtGhs(n: number, display?: RatesDisplayConfig | null) {
  return fmtFiat("GHS", n, display);
}
