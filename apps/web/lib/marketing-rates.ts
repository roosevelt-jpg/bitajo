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
  corridors: CorridorQuote[];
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
  const display = defaultRatesDisplay();
  return {
    source: "fallback",
    updatedAt: new Date().toISOString(),
    usdNgn,
    usdGhs,
    display,
    corridors: [
      {
        code: "GHS",
        country: "Ghana",
        countryCode: "GH",
        label: "Cedis (GHS)",
        symbol: "GH₵",
        enabled: true,
        usdMid: usdGhs,
        usdBuy: usdGhs * 1.006,
        usdSell: usdGhs * 0.994,
      },
      {
        code: "NGN",
        country: "Nigeria",
        countryCode: "NG",
        label: "Naira (NGN)",
        symbol: "₦",
        enabled: true,
        usdMid: usdNgn,
        usdBuy: usdNgn * 1.006,
        usdSell: usdNgn * 0.994,
      },
      {
        code: "CAD",
        country: "Canada",
        countryCode: "CA",
        label: "Dollar (CAD)",
        symbol: "C$",
        enabled: true,
        usdMid: 1.36,
        usdBuy: 1.36 * 1.006,
        usdSell: 1.36 * 0.994,
      },
      {
        code: "AED",
        country: "United Arab Emirates",
        countryCode: "AE",
        label: "Dirham (AED)",
        symbol: "د.إ",
        enabled: true,
        usdMid: 3.6725,
        usdBuy: 3.6725 * 1.006,
        usdSell: 3.6725 * 0.994,
      },
    ],
    assets,
  };
}

export function fmtFiat(
  currency: string,
  n: number,
  display?: RatesDisplayConfig | null,
  corridors?: CorridorQuote[] | null,
) {
  const fromCorridor = corridors?.find((c) => c.code === currency)?.symbol;
  const symbols = display?.currencySymbols ?? defaultRatesDisplay().currencySymbols;
  const prefix = fromCorridor ?? symbols[currency] ?? `${currency} `;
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
