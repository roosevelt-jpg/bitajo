"use client";

import { useEffect, useState } from "react";
import {
  ratesAreLive,
  unavailableMarketingRates,
  type CorridorQuote,
  type MarketingRatesPayload,
} from "@/lib/marketing-rates";
import { defaultRatesDisplay } from "@/lib/cms/pricing-types";

const POLL_MS = 8_000;

export function useMarketingRates(): MarketingRatesPayload {
  const [data, setData] = useState<MarketingRatesPayload>(() =>
    unavailableMarketingRates(),
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/marketing/rates", { cache: "no-store" });
        const body = (await res.json()) as MarketingRatesPayload;
        if (cancelled) return;
        if (
          res.ok &&
          (body.source === "live" || body.source === "coingecko") &&
          Array.isArray(body.assets) &&
          body.assets.length > 0
        ) {
          setData({
            ...body,
            display: body.display ?? defaultRatesDisplay(),
            corridors: body.corridors ?? [],
          });
          return;
        }
        setData((prev) =>
          ratesAreLive(prev)
            ? prev
            : unavailableMarketingRates(body.message ?? "Live rates unavailable"),
        );
      } catch {
        if (!cancelled) {
          setData((prev) => (ratesAreLive(prev) ? prev : unavailableMarketingRates()));
        }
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
  if (!ratesAreLive(rates)) return 0;
  const row = assetRow(rates, symbol);
  if (row) return row.priceUsd;
  if (symbol === "USD") return 1;
  return 0;
}

export function assetChange(rates: MarketingRatesPayload, symbol: string): number {
  if (!ratesAreLive(rates)) return 0;
  return assetRow(rates, symbol)?.changePct ?? 0;
}

export function corridorQuote(
  rates: MarketingRatesPayload,
  code: string,
): CorridorQuote | undefined {
  if (!ratesAreLive(rates)) return undefined;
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
  if (fiat === "NGN" && rates.usdNgn > 0) return rates.usdNgn;
  if (fiat === "GHS" && rates.usdGhs > 0) return rates.usdGhs;
  // Live corridor mid only. CMS extraFxPerUsd is legacy display metadata,
  // never a customer-facing price source.
  return 0;
}

export function assetBuyFiat(
  rates: MarketingRatesPayload,
  symbol: string,
  fiat: string,
): number {
  if (!ratesAreLive(rates)) return 0;
  const usd = assetUsd(rates, symbol);
  if (!(usd > 0) && symbol !== "USD") return 0;
  const row = assetRow(rates, symbol);
  const assetSpread = (row?.buySpreadPct ?? 0.8) / 100;
  if (fiat === "USD") return usd * (1 + assetSpread);

  const q = corridorQuote(rates, fiat);
  if (q) {
    return usd * q.usdBuy * (1 + assetSpread);
  }
  if (fiat === "NGN" && row?.buyNgn != null) return row.buyNgn;
  const mid = usdMidForFiat(rates, fiat);
  if (!(mid > 0)) return 0;
  return usd * mid * (1 + assetSpread);
}

export function assetSellFiat(
  rates: MarketingRatesPayload,
  symbol: string,
  fiat: string,
): number {
  if (!ratesAreLive(rates)) return 0;
  const usd = assetUsd(rates, symbol);
  if (!(usd > 0) && symbol !== "USD") return 0;
  const row = assetRow(rates, symbol);
  const assetSpread = (row?.sellSpreadPct ?? 0.8) / 100;
  if (fiat === "USD") return usd * (1 - assetSpread);

  const q = corridorQuote(rates, fiat);
  if (q) {
    return usd * q.usdSell * (1 - assetSpread);
  }
  if (fiat === "NGN" && row?.sellNgn != null) return row.sellNgn;
  const mid = usdMidForFiat(rates, fiat);
  if (!(mid > 0)) return 0;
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
