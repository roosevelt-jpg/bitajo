import { NextResponse } from "next/server";
import {
  COINGECKO_IDS,
  fallbackMarketingRates,
  type MarketingAssetRate,
  type MarketingRatesPayload,
} from "@/lib/marketing-rates";
import {
  applyBuySpread,
  applySellSpread,
  markupForSymbol,
  readPricingConfig,
} from "@/lib/cms/pricing-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE_MS = 45_000;
let cache: { at: number; body: MarketingRatesPayload; pricingAt: string } | null = null;

type GeckoRow = {
  usd?: number;
  ngn?: number;
  ghs?: number;
  usd_24h_change?: number;
  ngn_24h_change?: number;
};

async function fetchCoinGecko(): Promise<{
  assets: MarketingAssetRate[];
  usdNgn: number;
  usdGhs: number;
}> {
  const ids = [...new Set(Object.values(COINGECKO_IDS))].join(",");
  const url =
    `https://api.coingecko.com/api/v3/simple/price` +
    `?ids=${encodeURIComponent(ids)}` +
    `&vs_currencies=usd,ngn,ghs&include_24hr_change=true`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 45 },
  });
  if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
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
  const geckoGhs = raw["tether"]?.ghs ?? raw["usd-coin"]?.ghs;
  const usdGhs = typeof geckoGhs === "number" && geckoGhs > 0 ? geckoGhs : 15.2;

  assets.push({
    symbol: "USD",
    priceUsd: 1,
    priceNgn: usdNgn,
    changePct: usdt?.changePct ?? 0,
  });

  return { assets, usdNgn, usdGhs };
}

function withMarkups(
  mid: { assets: MarketingAssetRate[]; usdNgn: number; usdGhs: number },
  source: MarketingRatesPayload["source"],
): MarketingRatesPayload {
  const pricing = readPricingConfig();
  const fx = pricing.fx;
  const usdNgnMid = fx.mode === "manual" ? fx.usdNgnMid : mid.usdNgn;
  const usdGhsMid = fx.mode === "manual" ? fx.usdGhsMid : mid.usdGhs;

  const assets = mid.assets
    .map((a) => {
      const m = markupForSymbol(pricing, a.symbol);
      if (!m.enabled && a.symbol !== "USD") return null;
      const midNgn =
        a.symbol === "USD"
          ? usdNgnMid
          : fx.mode === "manual"
            ? a.priceUsd * usdNgnMid
            : a.priceNgn;
      return {
        ...a,
        priceNgn: midNgn,
        buyNgn: applyBuySpread(midNgn, m.buySpreadPct),
        sellNgn: applySellSpread(midNgn, m.sellSpreadPct),
        buySpreadPct: m.buySpreadPct,
        sellSpreadPct: m.sellSpreadPct,
      };
    })
    .filter(Boolean) as MarketingRatesPayload["assets"];

  return {
    source,
    updatedAt: new Date().toISOString(),
    usdNgn: usdNgnMid,
    usdGhs: usdGhsMid,
    usdNgnBuy: applyBuySpread(usdNgnMid, fx.usdNgnBuyMarkupPct),
    usdNgnSell: applySellSpread(usdNgnMid, fx.usdNgnSellMarkupPct),
    usdGhsBuy: applyBuySpread(usdGhsMid, fx.usdGhsBuyMarkupPct),
    usdGhsSell: applySellSpread(usdGhsMid, fx.usdGhsSellMarkupPct),
    pricingUpdatedAt: pricing.updatedAt,
    display: pricing.display,
    assets,
  };
}

export async function GET() {
  const pricing = readPricingConfig();
  const now = Date.now();
  if (
    cache &&
    now - cache.at < CACHE_MS &&
    cache.pricingAt === pricing.updatedAt
  ) {
    return NextResponse.json(cache.body, {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }

  try {
    const mid = await fetchCoinGecko();
    const body = withMarkups(mid, "coingecko");
    cache = { at: now, body, pricingAt: pricing.updatedAt };
    return NextResponse.json(body, {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch {
    const fb = fallbackMarketingRates();
    const body = withMarkups(
      {
        assets: fb.assets,
        usdNgn: fb.usdNgn,
        usdGhs: fb.usdGhs,
      },
      cache?.body.source === "coingecko" ? "coingecko" : "fallback",
    );
    return NextResponse.json(body, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=15",
        "Access-Control-Allow-Origin": "*",
        "X-Rates-Fallback": "1",
      },
    });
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
