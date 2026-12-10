"use client";

import { useEffect, useState } from "react";
import {
  fallbackMarketingRates,
  type CorridorQuote,
  type MarketingRatesPayload,
} from "@/lib/marketing-rates";
import { defaultRatesDisplay } from "@/lib/cms/pricing-types";

const POLL_MS = 30_000;

export function useMarketingRates(): MarketingRatesPayload {
  const [data, setData] = useState<MarketingRatesPayload>(() => fallbackMarketingRates());

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/marketing/rates", { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json()) as MarketingRatesPayload;
        if (!cancelled && Array.isArray(body.assets) && body.assets.length > 0) {
          setData({
            ...body,
            display: body.display ?? defaultRatesDisplay(),
            corridors: body.corridors ?? [],
          });
        }
      } catch {
        /* keep last good / fallback */
      }
    }

    void load();
    const id = window.setInterval(() => void load(), POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  return data;
}

export function assetRow(rates: MarketingRatesPayload, symbol: string) {
  return rates.assets.find((a) => a.symbol === symbol);
}

export function assetUsd(rates: MarketingRatesPayload, symbol: string): number {
  const row = assetRow(rates, symbol);
  if (row) return row.priceUsd;
  if (symbol === "USD") return 1;
  return 0;
}

export function assetChange(rates: MarketingRatesPayload, symbol: string): number {
  return assetRow(rates, symbol)?.changePct ?? 0;
}

export function corridorQuote(
  rates: MarketingRatesPayload,
  code: string,
): CorridorQuote | undefined {
  return rates.corridors?.find((c) => c.code === code && c.enabled !== false);
}

export function enabledCorridorCodes(rates: MarketingRatesPayload): string[] {
  const fromCorridors = (rates.corridors ?? [])
    .filter((c) => c.enabled !== false)
    .map((c) => c.code);
  if (fromCorridors.length) return fromCorridors;
  return rates.display?.quoteCurrencies ?? defaultRatesDisplay().quoteCurrencies ?? [];
}

function usdMidForFiat(rates: MarketingRatesPayload, fiat: string): number {
  if (fiat === "USD") return 1;
  const q = corridorQuote(rates, fiat);
  if (q) return q.usdMid;
  if (fiat === "NGN") return rates.usdNgn;
  if (fiat === "GHS") return rates.usdGhs;
  const extra = rates.display?.extraFxPerUsd?.[fiat];
  return typeof extra === "number" ? extra : 0;
}

export function assetBuyFiat(
  rates: MarketingRatesPayload,
  symbol: string,
  fiat: string,
): number {
  const usd = assetUsd(rates, symbol);
  const row = assetRow(rates, symbol);
  const assetSpread = (row?.buySpreadPct ?? 0.8) / 100;
  if (fiat === "USD") return usd * (1 + assetSpread);

  const q = corridorQuote(rates, fiat);
  if (q) {
    // Customer buys crypto paying local fiat → our sell (higher local per unit).
    return usd * q.usdBuy * (1 + assetSpread);
  }
  if (fiat === "NGN" && row?.buyNgn != null) return row.buyNgn;
  const mid = usdMidForFiat(rates, fiat);
  return usd * mid * (1 + assetSpread);
}

export function assetSellFiat(
  rates: MarketingRatesPayload,
  symbol: string,
  fiat: string,
): number {
  const usd = assetUsd(rates, symbol);
  const row = assetRow(rates, symbol);
  const assetSpread = (row?.sellSpreadPct ?? 0.8) / 100;
  if (fiat === "USD") return usd * (1 - assetSpread);

  const q = corridorQuote(rates, fiat);
  if (q) {
    // Customer sells crypto for local fiat → our buy (lower local per unit).
    return usd * q.usdSell * (1 - assetSpread);
  }
  if (fiat === "NGN" && row?.sellNgn != null) return row.sellNgn;
  const mid = usdMidForFiat(rates, fiat);
  return usd * mid * (1 - assetSpread);
}

/** @deprecated */
export function assetNgn(rates: MarketingRatesPayload, symbol: string): number {
  return assetUsd(rates, symbol) * rates.usdNgn;
}

export function assetBuyNgn(rates: MarketingRatesPayload, symbol: string): number {
  return assetBuyFiat(rates, symbol, "NGN");
}

export function assetSellNgn(rates: MarketingRatesPayload, symbol: string): number {
  return assetSellFiat(rates, symbol, "NGN");
}

export function assetBuyGhs(rates: MarketingRatesPayload, symbol: string): number {
  return assetBuyFiat(rates, symbol, "GHS");
}

export function assetSellGhs(rates: MarketingRatesPayload, symbol: string): number {
  return assetSellFiat(rates, symbol, "GHS");
}

export function displayConfig(rates: MarketingRatesPayload) {
  return rates.display ?? defaultRatesDisplay();
}
