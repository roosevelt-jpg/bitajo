/** CoinGecko mid-market fetch for public markets board (no API key). */

import { asHttpResponse } from "../common/http-response";

const IDS: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  USDT: "tether",
  USDC: "usd-coin",
  SOL: "solana",
  BNB: "binancecoin",
  TRX: "tron",
};

export type LivePriceRow = {
  symbol: string;
  priceUsd: number;
  priceNgn: number;
  changePct: number;
};

export type LivePricesSnapshot = {
  source: "coingecko";
  updatedAt: string;
  usdNgn: number;
  assets: LivePriceRow[];
};

let cache: { at: number; body: LivePricesSnapshot } | null = null;
const CACHE_MS = 45_000;

export async function fetchLivePrices(): Promise<LivePricesSnapshot> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_MS) return cache.body;

  const ids = [...new Set(Object.values(IDS))].join(",");
  const url =
    `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}` +
    `&vs_currencies=usd,ngn&include_24hr_change=true`;
  const res = asHttpResponse(
    await fetch(url, { headers: { Accept: "application/json" } }),
  );
  if (!res.ok) {
    throw new Error(`CoinGecko HTTP ${res.status} — markets fail-closed`);
  }
  const raw = (await res.json()) as Record<
    string,
    { usd?: number; ngn?: number; usd_24h_change?: number; ngn_24h_change?: number }
  >;

  const assets: LivePriceRow[] = [];
  for (const [symbol, id] of Object.entries(IDS)) {
    const row = raw[id];
    if (!row?.usd || !row?.ngn) continue;
    assets.push({
      symbol,
      priceUsd: row.usd,
      priceNgn: row.ngn,
      changePct: row.ngn_24h_change ?? row.usd_24h_change ?? 0,
    });
  }
  if (assets.length === 0) {
    throw new Error("CoinGecko returned no live market prices — fail-closed");
  }

  const usdt = assets.find((a) => a.symbol === "USDT");
  const usdNgn =
    usdt?.priceNgn ??
    assets.find((a) => a.priceNgn > 0 && a.priceUsd > 0)?.priceNgn! /
      Math.max(assets.find((a) => a.priceNgn > 0 && a.priceUsd > 0)!.priceUsd, 1e-9);
  if (!(usdNgn > 0)) {
    throw new Error("CoinGecko missing USD/NGN mid — markets fail-closed");
  }

  const body: LivePricesSnapshot = {
    source: "coingecko",
    updatedAt: new Date().toISOString(),
    usdNgn,
    assets,
  };
  cache = { at: now, body };
  return body;
}
