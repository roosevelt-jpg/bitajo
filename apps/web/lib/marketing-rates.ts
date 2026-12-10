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
};

export type MarketingRatesPayload = {
  source: "coingecko" | "fallback";
  updatedAt: string;
  usdNgn: number;
  usdGhs: number;
  assets: MarketingAssetRate[];
};

export function fallbackMarketingRates(): MarketingRatesPayload {
  const usdNgn = SAMPLE_NGN;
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
    usdGhs: 15.2,
    assets,
  };
}

export function priceMap(payload: MarketingRatesPayload): Record<string, number> {
  const out: Record<string, number> = { USD: 1 };
  for (const a of payload.assets) out[a.symbol] = a.priceUsd;
  return out;
}

export function ngnMap(payload: MarketingRatesPayload): Record<string, number> {
  const out: Record<string, number> = { USD: payload.usdNgn, NGN: 1 };
  for (const a of payload.assets) out[a.symbol] = a.priceNgn;
  return out;
}

export function fmtNgn(n: number) {
  return `₦${n.toLocaleString("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  })}`;
}

/** Indicative buy/sell from mid (0.8% half-spread each side). */
export function buySellNgn(midNgn: number) {
  return {
    buy: midNgn * 0.992,
    sell: midNgn * 1.008,
  };
}
