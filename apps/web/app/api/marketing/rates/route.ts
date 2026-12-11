import { NextResponse } from "next/server";
import {
  COINGECKO_IDS,
  fallbackMarketingRates,
  type CorridorQuote,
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

async function fetchCoinGecko(vsList: string[]): Promise<{
  assets: MarketingAssetRate[];
  vsMids: Record<string, number>;
}> {
  const ids = [...new Set(Object.values(COINGECKO_IDS))].join(",");
  const vs = [...new Set(["usd", ...vsList.map((v) => v.toLowerCase())])].join(",");
  const url =
    `https://api.coingecko.com/api/v3/simple/price` +
    `?ids=${encodeURIComponent(ids)}` +
    `&vs_currencies=${encodeURIComponent(vs)}&include_24hr_change=true`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 45 },
  });
  if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
  const raw = (await res.json()) as Record<string, Record<string, number>>;

  const assets: MarketingAssetRate[] = [];
  for (const [symbol, id] of Object.entries(COINGECKO_IDS)) {
    const row = raw[id];
    if (!row?.usd) continue;
    const ngn = row.ngn ?? row.usd * 1598;
    assets.push({
      symbol,
      priceUsd: row.usd,
      priceNgn: ngn,
      changePct: row.ngn_24h_change ?? row.usd_24h_change ?? 0,
    });
  }
  if (assets.length === 0) throw new Error("CoinGecko returned no assets");

  const tether = raw["tether"] ?? {};
  const vsMids: Record<string, number> = {};
  for (const key of Object.keys(tether)) {
    if (key.endsWith("_24h_change")) continue;
    if (key === "usd") continue;
    const n = tether[key];
    if (typeof n === "number" && n > 0) vsMids[key.toLowerCase()] = n;
  }

  const usdNgn = vsMids.ngn ?? assets.find((a) => a.symbol === "USDT")?.priceNgn ?? 1598;
  assets.push({
    symbol: "USD",
    priceUsd: 1,
    priceNgn: usdNgn,
    changePct: assets.find((a) => a.symbol === "USDT")?.changePct ?? 0,
  });

  return { assets, vsMids };
}

function withMarkups(
  mid: { assets: MarketingAssetRate[]; vsMids: Record<string, number> },
  source: MarketingRatesPayload["source"],
): MarketingRatesPayload {
  const pricing = readPricingConfig();
  const corridorsCfg = pricing.corridors?.length
    ? pricing.corridors
    : [];

  const corridorQuotes: CorridorQuote[] = corridorsCfg.map((c) => {
    const vs = (c.coingeckoVs || c.code).toLowerCase();
    const liveMid = mid.vsMids[vs];
    const usdMid =
      c.rateMode === "manual" || !(typeof liveMid === "number" && liveMid > 0)
        ? c.usdMid
        : liveMid;
    return {
      code: c.code,
      country: c.country,
      countryCode: c.countryCode,
      label: c.label,
      symbol: c.symbol,
      enabled: c.enabled !== false,
      usdMid,
      usdBuy: applyBuySpread(usdMid, c.buyMarkupPct),
      usdSell: applySellSpread(usdMid, c.sellMarkupPct),
    };
  });

  const ngnQ = corridorQuotes.find((c) => c.code === "NGN");
  const ghsQ = corridorQuotes.find((c) => c.code === "GHS");
  const usdNgnMid = ngnQ?.usdMid ?? pricing.fx.usdNgnMid;
  const usdGhsMid = ghsQ?.usdMid ?? pricing.fx.usdGhsMid;

  const assets = mid.assets
    .map((a) => {
      const m = markupForSymbol(pricing, a.symbol);
      if (!m.enabled && a.symbol !== "USD") return null;
      const midNgn = a.symbol === "USD" ? usdNgnMid : a.priceUsd * usdNgnMid;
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
    usdNgnBuy: ngnQ?.usdBuy ?? applyBuySpread(usdNgnMid, pricing.fx.usdNgnBuyMarkupPct),
    usdNgnSell: ngnQ?.usdSell ?? applySellSpread(usdNgnMid, pricing.fx.usdNgnSellMarkupPct),
    usdGhsBuy: ghsQ?.usdBuy ?? applyBuySpread(usdGhsMid, pricing.fx.usdGhsBuyMarkupPct),
    usdGhsSell: ghsQ?.usdSell ?? applySellSpread(usdGhsMid, pricing.fx.usdGhsSellMarkupPct),
    pricingUpdatedAt: pricing.updatedAt,
    display: pricing.display,
    corridors: corridorQuotes,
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

  const vsList = (pricing.corridors ?? [])
    .filter((c) => c.enabled && c.rateMode === "live")
    .map((c) => c.coingeckoVs || c.code.toLowerCase());

  try {
    const mid = await fetchCoinGecko(vsList.length ? vsList : ["ngn", "ghs"]);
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
        vsMids: {
          ngn: fb.usdNgn,
          ghs: fb.usdGhs,
          cad: 1.36,
          aed: 3.6725,
        },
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
