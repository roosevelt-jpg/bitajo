"use client";

import { useEffect, useState } from "react";
import {
  fallbackMarketingRates,
  type MarketingRatesPayload,
} from "@/lib/marketing-rates";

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
          setData(body);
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

export function assetNgn(rates: MarketingRatesPayload, symbol: string): number {
  const row = assetRow(rates, symbol);
  if (row) return row.priceNgn;
  if (symbol === "USD") return rates.usdNgn;
  if (symbol === "NGN") return 1;
  return 0;
}

export function assetBuyNgn(rates: MarketingRatesPayload, symbol: string): number {
  const row = assetRow(rates, symbol);
  if (row?.buyNgn != null) return row.buyNgn;
  return assetNgn(rates, symbol) * 1.008;
}

export function assetSellNgn(rates: MarketingRatesPayload, symbol: string): number {
  const row = assetRow(rates, symbol);
  if (row?.sellNgn != null) return row.sellNgn;
  return assetNgn(rates, symbol) * 0.992;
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
