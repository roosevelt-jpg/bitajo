"use client";

import { fmtFiat } from "@/lib/marketing-rates";
import {
  assetBuyFiat,
  assetSellFiat,
  displayConfig,
  enabledCorridorCodes,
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

function resolveQuote(
  label: string,
  sublabel: string,
  explicit: string | undefined,
  defaultQuote: string,
  quoteCurrencies: string[],
) {
  if (explicit && /^[A-Za-z]{2,8}$/.test(explicit)) return explicit;
  const hay = `${label} ${sublabel}`.toLowerCase();
  for (const code of quoteCurrencies) {
    const lc = code.toLowerCase();
    if (hay.includes(lc)) return code;
  }
  if (hay.includes("cedi")) return quoteCurrencies.find((c) => c === "GHS") ?? defaultQuote;
  if (hay.includes("naira")) return quoteCurrencies.find((c) => c === "NGN") ?? defaultQuote;
  if (hay.includes("canada") || hay.includes("cad")) {
    return quoteCurrencies.find((c) => c === "CAD") ?? defaultQuote;
  }
  if (hay.includes("uae") || hay.includes("dirham") || hay.includes("aed")) {
    return quoteCurrencies.find((c) => c === "AED") ?? defaultQuote;
  }
  return defaultQuote;
}

export function LiveRateHighlights({
  rows,
}: {
  rows: Array<{ symbol: string; label: string; sublabel: string; quote?: string }>;
}) {
  const rates = useMarketingRates();
  const display = displayConfig(rates);
  const quoteCurrencies =
    display.quoteCurrencies?.length ? display.quoteCurrencies : enabledCorridorCodes(rates);
  return (
    <div className="list rise-in" style={{ marginTop: 16 }}>
      {rows.map((row, i) => {
        const fiat = resolveQuote(
          row.label,
          row.sublabel,
          row.quote,
          display.defaultQuote,
          quoteCurrencies,
        );
        const px = assetSellFiat(rates, row.symbol, fiat) || assetBuyFiat(rates, row.symbol, fiat);
        return (
          <div className="li rate-row" key={`${row.symbol}-${row.label}-${i}`}>
            <span className={coinClass(row.symbol)}>{coinGlyph(row.symbol)}</span>
            <div className="grow">
              <div className="t">{row.label}</div>
              <div className="s">{row.sublabel}</div>
            </div>
            <b className="num rate-flash">
              {fmtFiat(fiat, px || 0, display, rates.corridors)}
            </b>
          </div>
        );
      })}
    </div>
  );
}
