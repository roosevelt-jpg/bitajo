import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { readOpsConfig } from "../ops/ops-config-store";
import { fetchLivePrices } from "./live-prices";

@Injectable()
export class MarketsService {
  async ratesSnapshot() {
    const rates = readOpsConfig().rates;
    let live;
    try {
      live = await fetchLivePrices();
    } catch (err) {
      throw new ServiceUnavailableException(
        err instanceof Error
          ? err.message
          : "Live market prices unavailable",
      );
    }

    const liveBySymbol = new Map(
      live.assets.map((a) => [a.symbol.toUpperCase(), a] as const),
    );
    const byAsset = new Map(
      rates.crypto.map((c) => [c.asset.toUpperCase(), c] as const),
    );

    const usdNgn = live.usdNgn;

    const assets = live.assets
      .map((liveRow) => {
        const symbol = liveRow.symbol.toUpperCase();
        const row = byAsset.get(symbol);
        return {
          symbol,
          priceUsd: liveRow.priceUsd,
          priceNgn: liveRow.priceNgn,
          changePct: liveRow.changePct,
          live: true,
          buySpreadPct: row?.buySpreadPct ?? null,
          sellSpreadPct: row?.sellSpreadPct ?? null,
        };
      })
      .sort((a, b) => a.symbol.localeCompare(b.symbol));

    return {
      base: "USD",
      source: "coingecko",
      updatedAt: live.updatedAt,
      usdNgn,
      btcUsd: liveBySymbol.get("BTC")?.priceUsd ?? null,
      usdtUsd: liveBySymbol.get("USDT")?.priceUsd ?? null,
      assets,
      fx: rates.fx,
    };
  }
}
