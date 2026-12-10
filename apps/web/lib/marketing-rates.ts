import { SAMPLE_NGN, SAMPLE_PX } from "@/lib/cms/samples";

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
  assets: MarketingAssetRate[];
};

export type FiatQuote = "GHS" | "NGN";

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
    assets,
  };
}

export function fmtNgn(n: number) {
  return `₦${n.toLocaleString("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  })}`;
}

export function fmtGhs(n: number) {
  return `GH₵${n.toLocaleString("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  })}`;
}

export function fmtFiat(currency: FiatQuote | string, n: number) {
  if (currency === "GHS") return fmtGhs(n);
  if (currency === "NGN") return fmtNgn(n);
  if (currency === "USD") {
    return `$${n.toLocaleString("en-US", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    })}`;
  }
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
