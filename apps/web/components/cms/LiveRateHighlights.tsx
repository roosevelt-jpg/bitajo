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

export function LiveRateHighlights({
  rows,
}: {
  rows: Array<{ symbol: string; label: string; sublabel: string }>;
}) {
  const rates = useMarketingRates();
  return (
    <div className="list rise-in" style={{ marginTop: 24 }}>
      {rows.map((row) => (
        <div className="li rate-row" key={row.symbol}>
          <span className={coinClass(row.symbol)}>{coinGlyph(row.symbol)}</span>
          <div className="grow">
            <div className="t">{row.label}</div>
            <div className="s">{row.sublabel}</div>
          </div>
          <b className="num rate-flash">{fmtNgn(assetBuyNgn(rates, row.symbol) || 0)}</b>
        </div>
      ))}
    </div>
  );
}
