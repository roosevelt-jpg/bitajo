import { mobileApi } from "@/lib/api";
import { kvGetJson, kvSetJson } from "@/lib/kv";

export type MarketRate = {
  symbol: string;
  priceUsd: number;
  changePct: number;
  live: boolean;
};

export type RatesBoard = {
  base: string;
  updatedAt: string;
  usdNgn: number;
  assets: MarketRate[];
};

const CACHE_KEY = "markets.rates";

let memory: RatesBoard | null = null;

export function formatUsdPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return "—";
  if (price >= 1000) {
    return `$${price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  }
  if (price >= 1) {
    return `$${price.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
  return `$${price.toLocaleString(undefined, { maximumFractionDigits: 6 })}`;
}

export async function getRatesBoard(force = false): Promise<RatesBoard | null> {
  if (!force && memory) return memory;
  try {
    const data = await mobileApi.marketRates();
    memory = {
      base: data.base,
      updatedAt: data.updatedAt,
      usdNgn: data.usdNgn,
      assets: data.assets.map((a) => ({
        symbol: a.symbol,
        priceUsd: a.priceUsd,
        changePct: a.changePct,
        live: a.live,
      })),
    };
    void kvSetJson(CACHE_KEY, memory);
    return memory;
  } catch {
    if (memory) return memory;
    const cached = await kvGetJson<RatesBoard>(CACHE_KEY);
    if (cached && cached.assets.some((a) => a.live && a.priceUsd > 0)) {
      memory = cached;
      return cached;
    }
    return null;
  }
}

export function priceForSymbol(
  board: RatesBoard | null,
  symbol: string,
): MarketRate | null {
  if (!board) return null;
  return board.assets.find((a) => a.symbol.toUpperCase() === symbol.toUpperCase()) ?? null;
}
