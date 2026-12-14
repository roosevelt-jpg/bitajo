"use client";

import { CoinBadge } from "@/components/ui/CoinBadge";
import { ratesAreLive } from "@/lib/marketing-rates";
import { assetChange, assetUsd, useMarketingRates } from "@/lib/use-marketing-rates";

const NAMES: Record<string, string> = {
  BTC: "Bitcoin",
  ETH: "Ethereum",
  USDT: "Tether",
  USDC: "USD Coin",
  SOL: "Solana",
  BNB: "BNB",
  TRX: "TRON",
};

export function LiveAssetListVisual({
  symbols = ["BTC", "ETH", "USDT", "SOL", "BNB", "TRX"],
}: {
  symbols?: string[];
}) {
  const rates = useMarketingRates();
  const live = ratesAreLive(rates);

  if (!live) {
    return (
      <div className="card soft" style={{ padding: 28 }}>
        <p className="muted" role="status">
          {rates.message ?? "Live rates unavailable"}
        </p>
      </div>
    );
  }

  return (
    <div className="card soft" style={{ padding: 28 }}>
      <div className="list">
        {symbols.map((sym) => {
          const px = assetUsd(rates, sym);
          const ch = assetChange(rates, sym);
          const cls = ch > 0 ? "up" : ch < 0 ? "down" : "muted";
          const sign = ch > 0 ? "+" : "";
          return (
            <div className="li" key={sym}>
              <CoinBadge symbol={sym} />
              <div className="grow">
                <div className="t">{NAMES[sym] ?? sym}</div>
                <div className="s">{sym}</div>
              </div>
              <div className="r">
                <b className="num">
                  {px > 0
                    ? `$${px.toLocaleString("en-US", { maximumFractionDigits: px >= 1 ? 2 : 4 })}`
                    : "—"}
                </b>
                <div className={`${cls} small`}>
                  {px > 0 ? `${sign}${ch.toFixed(1)}%` : "—"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
