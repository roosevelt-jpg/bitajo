import { Injectable } from "@nestjs/common";
import { readOpsConfig } from "../ops/ops-config-store";
import { fetchLivePrices } from "./live-prices";

const FALLBACK_USD: Record<string, number> = {
  BTC: 96420,
  ETH: 3450,
  SOL: 178,
  USDT: 1,
  USDC: 1,
  USD: 1,
  BNB: 610,
  TRX: 0.24,
};

@Injectable()
export class MarketsService {
  async ratesSnapshot() {
    const rates = readOpsConfig().rates;
    const live = await fetchLivePrices();
    const liveBySymbol = new Map(
      (live?.assets ?? []).map((a) => [a.symbol.toUpperCase(), a] as const),
    );
    const byAsset = new Map(
      rates.crypto.map((c) => [c.asset.toUpperCase(), c] as const),
    );

    const symbols = new Set<string>([
      ...Object.keys(FALLBACK_USD),
      ...rates.crypto.map((c) => c.asset.toUpperCase()),
      ...(live?.assets.map((a) => a.symbol) ?? []),
    ]);

    const usdNgn = live?.usdNgn ?? rates.usdNgnBase;

    const assets = [...symbols]
      .filter((s) => s !== "USD" && s !== "NGN" && s !== "GHS")
      .sort()
      .map((symbol) => {
        const row = byAsset.get(symbol);
        const liveRow = liveBySymbol.get(symbol);
        const priceUsd =
          liveRow?.priceUsd ??
          row?.marketUsd ??
          (symbol === "BTC" ? rates.btcUsd : undefined) ??
          (symbol === "USDT" ? rates.usdtUsd : undefined) ??
          FALLBACK_USD[symbol] ??
          0;
        return {
          symbol,
          priceUsd,
          priceNgn: liveRow?.priceNgn ?? priceUsd * usdNgn,
          changePct: liveRow?.changePct ?? 0,
          live: Boolean(liveRow) || (row?.live ?? priceUsd > 0),
          buySpreadPct: row?.buySpreadPct ?? null,
          sellSpreadPct: row?.sellSpreadPct ?? null,
        };
      });

    return {
      base: "USD",
      source: live ? "coingecko+ops" : "ops",
      updatedAt: live?.updatedAt ?? rates.updatedAt,
      usdNgn,
      btcUsd: liveBySymbol.get("BTC")?.priceUsd ?? rates.btcUsd,
      usdtUsd: liveBySymbol.get("USDT")?.priceUsd ?? rates.usdtUsd,
      assets,
      fx: rates.fx,
    };
  }
}
