"use client";

import { CoinBadge } from "@/components/ui/CoinBadge";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { fmtFiat, ratesAreLive } from "@/lib/marketing-rates";
import {
  assetBuyFiat,
  assetSellFiat,
  displayConfig,
  enabledCorridorCodes,
  useMarketingRates,
} from "@/lib/use-marketing-rates";

export type RateHighlightRow = {
  symbol: string;
  label: string;
  sublabel: string;
  quote?: string;
};

/** Existing homepage corridors — used when CMS highlight rows are missing. */
export const DEFAULT_RATE_HIGHLIGHT_ROWS: RateHighlightRow[] = [
  {
    symbol: "USDT",
    label: "USDT to Cedis",
    sublabel: "TRC20, ERC20, BEP20 → GHS",
    quote: "GHS",
  },
  {
    symbol: "USDT",
    label: "USDT to Naira",
    sublabel: "TRC20, ERC20, BEP20 → NGN",
    quote: "NGN",
  },
  {
    symbol: "USDT",
    label: "USDT to Canada",
    sublabel: "TRC20, ERC20, BEP20 → CAD",
    quote: "CAD",
  },
  {
    symbol: "USDT",
    label: "USDT to UAE",
    sublabel: "TRC20, ERC20, BEP20 → AED",
    quote: "AED",
  },
];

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

function HighlightRow({
  row,
  fiat,
  live,
  price,
}: {
  row: RateHighlightRow;
  fiat: string;
  live: boolean;
  price: string;
}) {
  return (
    <div className="li rate-row rate-highlight-row">
      <CoinBadge symbol={row.symbol} />
      <CountryFlag currency={fiat} title={row.label} />
      <div className="grow">
        <div className="t">{row.label}</div>
        <div className="s">{row.sublabel}</div>
      </div>
      <b className="num" dir="ltr">
        {live ? price : "—"}
      </b>
    </div>
  );
}

export function LiveRateHighlights({ rows }: { rows: RateHighlightRow[] }) {
  const rates = useMarketingRates();
  const display = displayConfig(rates);
  const live = ratesAreLive(rates);
  const quoteCurrencies =
    display.quoteCurrencies?.length ? display.quoteCurrencies : enabledCorridorCodes(rates);
  const sourceRows = rows.length ? rows : DEFAULT_RATE_HIGHLIGHT_ROWS;
  const rowCount = Math.max(sourceRows.length, 1);

  const prepared = sourceRows.map((row) => {
    const fiat = resolveQuote(
      row.label,
      row.sublabel,
      row.quote,
      display.defaultQuote,
      quoteCurrencies,
    );
    const px = assetSellFiat(rates, row.symbol, fiat) || assetBuyFiat(rates, row.symbol, fiat);
    return {
      row,
      fiat,
      price: fmtFiat(fiat, px, display, rates.corridors),
    };
  });

  return (
    <div
      className="rate-highlights"
      style={{ ["--rate-row-count" as string]: String(rowCount) }}
    >
      <div className="rate-highlights-viewport" aria-label="Currency pair rates">
        <div className="rate-highlights-track">
          <div className="rate-highlights-group">
            {prepared.map((item, i) => (
              <HighlightRow
                key={`pair-${item.row.symbol}-${item.row.label}-${i}`}
                row={item.row}
                fiat={item.fiat}
                live={live}
                price={item.price}
              />
            ))}
          </div>
          {[1, 2].map((copy) => (
            <div className="rate-highlights-group" aria-hidden="true" key={`pair-copy-${copy}`}>
              {prepared.map((item, i) => (
                <HighlightRow
                  key={`pair-dup-${copy}-${item.row.symbol}-${item.row.label}-${i}`}
                  row={item.row}
                  fiat={item.fiat}
                  live={live}
                  price={item.price}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
