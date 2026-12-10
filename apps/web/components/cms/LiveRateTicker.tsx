"use client";

import { fmtNgn } from "@/lib/marketing-rates";
import { assetBuyNgn, useMarketingRates } from "@/lib/use-marketing-rates";

function coinClass(symbol: string) {
  return `coin sm c-${symbol.toLowerCase()}`;
}

function coinGlyph(symbol: string) {
  const map: Record<string, string> = {
    BTC: "₿",
    ETH: "Ξ",
    USDT: "T",
    USDC: "$",
    SOL: "S",
    BNB: "B",
    TRX: "T",
    USD: "$",
  };
  return map[symbol] ?? symbol[0];
}

export function LiveRateTicker({ assets }: { assets: string[] }) {
  const rates = useMarketingRates();
  const safe = assets.filter((c) => /^[A-Za-z0-9]{1,16}$/.test(c));
  const ticks = [0, 1].flatMap((dup) =>
    safe.map((c) => (
      <span key={`${dup}-${c}`} className="tick-item">
        <span className={coinClass(c)}>{coinGlyph(c)}</span>
        <b>
          {c}
          /NGN
        </b>
        <span className="num rate-flash">{fmtNgn(assetBuyNgn(rates, c) || 1)}</span>
      </span>
    )),
  );

  return (
    <div
      className="ticker"
      aria-label="Live mid-market rates"
      data-rates-source={rates.source}
      title={`Updated ${new Date(rates.updatedAt).toLocaleTimeString()}`}
    >
      <div className="track">{ticks}</div>
    </div>
  );
}
