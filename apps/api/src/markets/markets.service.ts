import { Injectable } from "@nestjs/common";
import { readOpsConfig } from "../ops/ops-config-store";

const FALLBACK_USD: Record<string, number> = {
  BTC: 96420,
  ETH: 3450,
  SOL: 178,
  USDT: 1,
  USDC: 1,
  USD: 1,
};

@Injectable()
export class MarketsService {
  ratesSnapshot() {
    const rates = readOpsConfig().rates;
    const byAsset = new Map(
      rates.crypto.map((c) => [c.asset.toUpperCase(), c] as const),
    );

    const symbols = new Set<string>([
      ...Object.keys(FALLBACK_USD),
      ...rates.crypto.map((c) => c.asset.toUpperCase()),
    ]);

    const assets = [...symbols]
      .filter((s) => s !== "USD" && s !== "NGN" && s !== "GHS")
      .sort()
      .map((symbol) => {
        const row = byAsset.get(symbol);
        const priceUsd =
          row?.marketUsd ??
          (symbol === "BTC" ? rates.btcUsd : undefined) ??
          (symbol === "USDT" ? rates.usdtUsd : undefined) ??
          FALLBACK_USD[symbol] ??
          0;
        return {
          symbol,
          priceUsd,
          changePct: 0,
          live: row?.live ?? priceUsd > 0,
          buySpreadPct: row?.buySpreadPct ?? null,
          sellSpreadPct: row?.sellSpreadPct ?? null,
        };
      });

    return {
      base: "USD",
      updatedAt: rates.updatedAt,
      usdNgn: rates.usdNgnBase,
      btcUsd: rates.btcUsd,
      usdtUsd: rates.usdtUsd,
      assets,
      fx: rates.fx,
    };
  }
}
