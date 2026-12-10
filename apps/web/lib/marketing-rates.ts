import { SAMPLE_NGN, SAMPLE_PX } from "@/lib/cms/samples";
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

export type MarketingRatesPayload = {
  source: "coingecko" | "fallback";
  updatedAt: string;
  usdNgn: number;
  usdGhs: number;
  usdNgnBuy?: number;
  usdNgnSell?: number;
  usdGhsBuy?: number;
  usdGhsSell?: number;
  pricingUpdatedAt?: string;
  display: RatesDisplayConfig;
  assets: MarketingAssetRate[];
};

export function fallbackMarketingRates(): MarketingRatesPayload {
  const usdNgn = SAMPLE_NGN;
  const usdGhs = 15.2;
  const assets = Object.entries(SAMPLE_PX).map(([symbol, priceUsd]) => ({
    symbol,
    priceUsd,
    priceNgn: priceUsd * usdNgn,
    changePct: 0,
  }));
  return {
    source: "fallback",
    updatedAt: new Date().toISOString(),
    usdNgn,
    usdGhs,
    display: defaultRatesDisplay(),
    assets,
  };
}

export function fmtFiat(
  currency: string,
  n: number,
  display?: RatesDisplayConfig | null,
) {
  const symbols = display?.currencySymbols ?? defaultRatesDisplay().currencySymbols;
  const prefix = symbols[currency] ?? `${currency} `;
  const digits = currency === "USD" && n < 2 ? 4 : 2;
  return `${prefix}${n.toLocaleString("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: Math.min(2, digits),
  })}`;
}

/** @deprecated prefer fmtFiat */
export function fmtNgn(n: number, display?: RatesDisplayConfig | null) {
  return fmtFiat("NGN", n, display);
}

export function fmtGhs(n: number, display?: RatesDisplayConfig | null) {
  return fmtFiat("GHS", n, display);
}
