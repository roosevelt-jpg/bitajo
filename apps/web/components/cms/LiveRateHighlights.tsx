"use client";

import { fmtNgn } from "@/lib/marketing-rates";
import {
  assetBuyNgn,
  assetSellNgn,
  assetUsd,
  useMarketingRates,
} from "@/lib/use-marketing-rates";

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

function fmtGhs(n: number) {
  return `GH₵${n.toLocaleString("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  })}`;
}

function quoteLabel(
  rates: ReturnType<typeof useMarketingRates>,
  symbol: string,
  label: string,
  sublabel: string,
) {
  const hay = `${label} ${sublabel}`.toLowerCase();
  const wantsGhs = hay.includes("cedi") || hay.includes("ghs");
  const usd = assetUsd(rates, symbol) || (symbol === "USD" ? 1 : 0);
  if (wantsGhs) {
    const ghsPerUsd = rates.usdGhsSell ?? rates.usdGhs;
    if (symbol === "USD") return fmtGhs(ghsPerUsd);
    return fmtGhs(usd * ghsPerUsd);
  }
  // Customer converting crypto → fiat sees our buy (their sell).
  const ngn = assetSellNgn(rates, symbol) || assetBuyNgn(rates, symbol) || 0;
  return fmtNgn(ngn);
}

export function LiveRateHighlights({
  rows,
}: {
  rows: Array<{ symbol: string; label: string; sublabel: string }>;
}) {
  const rates = useMarketingRates();
  return (
    <div className="list rise-in" style={{ marginTop: 24 }}>
      {rows.map((row, i) => (
        <div className="li rate-row" key={`${row.symbol}-${row.label}-${i}`}>
          <span className={coinClass(row.symbol)}>{coinGlyph(row.symbol)}</span>
          <div className="grow">
            <div className="t">{row.label}</div>
            <div className="s">{row.sublabel}</div>
          </div>
          <b className="num rate-flash">{quoteLabel(rates, row.symbol, row.label, row.sublabel)}</b>
        </div>
      ))}
    </div>
  );
}
