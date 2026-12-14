import { NextResponse } from "next/server";
import {
  COINGECKO_IDS,
  unavailableMarketingRates,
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

const CORS = {
  "Access-Control-Allow-Origin": "*",
};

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
    if (!row?.usd || typeof row.ngn !== "number" || row.ngn <= 0) continue;
    assets.push({
      symbol,
      priceUsd: row.usd,
      priceNgn: row.ngn,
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

  const usdNgn = vsMids.ngn ?? assets.find((a) => a.symbol === "USDT")?.priceNgn;
  if (!(typeof usdNgn === "number" && usdNgn > 0)) {
    throw new Error("CoinGecko missing NGN mid");
  }
  assets.push({
    symbol: "USD",
    priceUsd: 1,
    priceNgn: usdNgn,
    changePct: assets.find((a) => a.symbol === "USDT")?.changePct ?? 0,
  });

  return { assets, vsMids };
}

function withMarkups(mid: {
  assets: MarketingAssetRate[];
  vsMids: Record<string, number>;
}): MarketingRatesPayload {
  const pricing = readPricingConfig();
  const corridorsCfg = pricing.corridors?.length ? pricing.corridors : [];

  const corridorQuotes: CorridorQuote[] = [];
  for (const c of corridorsCfg) {
    if (c.enabled === false) continue;
    const vs = (c.coingeckoVs || c.code).toLowerCase();
    const liveMid = mid.vsMids[vs];
    let usdMid: number | null = null;
    if (c.rateMode === "manual" && typeof c.usdMid === "number" && c.usdMid > 0) {
      usdMid = c.usdMid;
    } else if (typeof liveMid === "number" && liveMid > 0) {
      usdMid = liveMid;
    }
    if (usdMid == null) continue;
    corridorQuotes.push({
      code: c.code,
      country: c.country,
      countryCode: c.countryCode,
      label: c.label,
      symbol: c.symbol,
      enabled: true,
      usdMid,
      usdBuy: applyBuySpread(usdMid, c.buyMarkupPct),
      usdSell: applySellSpread(usdMid, c.sellMarkupPct),
    });
  }

  const ngnQ = corridorQuotes.find((c) => c.code === "NGN");
  const ghsQ = corridorQuotes.find((c) => c.code === "GHS");
  if (!ngnQ || !ghsQ) {
    throw new Error("Live NGN/GHS corridor mids unavailable");
  }
  const usdNgnMid = ngnQ.usdMid;
  const usdGhsMid = ghsQ.usdMid;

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

  if (assets.filter((a) => a.symbol !== "USD").length === 0) {
    throw new Error("No live asset quotes after markup");
  }

  return {
    source: "coingecko",
    updatedAt: new Date().toISOString(),
    usdNgn: usdNgnMid,
    usdGhs: usdGhsMid,
    usdNgnBuy: ngnQ.usdBuy,
    usdNgnSell: ngnQ.usdSell,
    usdGhsBuy: ghsQ.usdBuy,
    usdGhsSell: ghsQ.usdSell,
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
    cache.pricingAt === pricing.updatedAt &&
    cache.body.source === "coingecko"
  ) {
    return NextResponse.json(cache.body, {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        ...CORS,
      },
    });
  }

  const vsList = (pricing.corridors ?? [])
    .filter((c) => c.enabled && c.rateMode === "live")
    .map((c) => c.coingeckoVs || c.code.toLowerCase());

  try {
    const mid = await fetchCoinGecko(vsList.length ? vsList : ["ngn", "ghs"]);
    const body = withMarkups(mid);
    cache = { at: now, body, pricingAt: pricing.updatedAt };
    return NextResponse.json(body, {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        ...CORS,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Live rates unavailable";
    return NextResponse.json(
      unavailableMarketingRates(`Live rates unavailable: ${message}`),
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
          ...CORS,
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
