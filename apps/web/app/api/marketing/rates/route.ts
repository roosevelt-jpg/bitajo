import { NextResponse } from "next/server";
import {
  COINGECKO_IDS,
  fallbackMarketingRates,
  type MarketingAssetRate,
  type MarketingRatesPayload,
} from "@/lib/marketing-rates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE_MS = 45_000;
let cache: { at: number; body: MarketingRatesPayload } | null = null;

type GeckoRow = {
  usd?: number;
  ngn?: number;
  ghs?: number;
  usd_24h_change?: number;
  ngn_24h_change?: number;
};

async function fetchCoinGecko(): Promise<MarketingRatesPayload> {
  const ids = [...new Set(Object.values(COINGECKO_IDS))].join(",");
  const url =
    `https://api.coingecko.com/api/v3/simple/price` +
    `?ids=${encodeURIComponent(ids)}` +
    `&vs_currencies=usd,ngn,ghs&include_24hr_change=true`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 45 },
  });
  if (!res.ok) {
    throw new Error(`CoinGecko HTTP ${res.status}`);
  }
  const raw = (await res.json()) as Record<string, GeckoRow>;

  const assets: MarketingAssetRate[] = [];
  for (const [symbol, id] of Object.entries(COINGECKO_IDS)) {
    const row = raw[id];
    if (!row?.usd || !row?.ngn) continue;
    assets.push({
      symbol,
      priceUsd: row.usd,
      priceNgn: row.ngn,
      changePct: row.ngn_24h_change ?? row.usd_24h_change ?? 0,
    });
  }

  if (assets.length === 0) throw new Error("CoinGecko returned no assets");

  const usdt = assets.find((a) => a.symbol === "USDT");
  const usdNgn = usdt?.priceNgn ?? assets[0]!.priceNgn / Math.max(assets[0]!.priceUsd, 1e-9);
  const geckoUsd = raw["tether"]?.ghs ?? raw["usd-coin"]?.ghs;
  const usdGhs = typeof geckoUsd === "number" && geckoUsd > 0 ? geckoUsd : 15.2;

  // Synthetic USD row for calculators
  assets.push({
    symbol: "USD",
    priceUsd: 1,
    priceNgn: usdNgn,
    changePct: usdt?.changePct ?? 0,
  });

  return {
    source: "coingecko",
    updatedAt: new Date().toISOString(),
    usdNgn,
    usdGhs,
    assets,
  };
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_MS) {
    return NextResponse.json(cache.body, {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }

  try {
    const body = await fetchCoinGecko();
    cache = { at: now, body };
    return NextResponse.json(body, {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch {
    const body = cache?.body ?? fallbackMarketingRates();
    return NextResponse.json(
      { ...body, source: body.source === "coingecko" ? "coingecko" : "fallback" },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=15",
          "Access-Control-Allow-Origin": "*",
          "X-Rates-Fallback": "1",
        },
      },
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
