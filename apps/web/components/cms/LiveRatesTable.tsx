"use client";

import Link from "next/link";
import { useState } from "react";
import { RateCalculator } from "@/components/cms/RateCalculator";
import { fmtFiat, type FiatQuote } from "@/lib/marketing-rates";
import { safeCmsHref } from "@/lib/cms/safe-href";
import {
  assetBuyFiat,
  assetChange,
  assetSellFiat,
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

function fmtPct(n: number) {
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

export function LiveRatesTable({
  assets,
  ctaLabel,
  ctaHref,
  calculator,
}: {
  assets: string[];
  ctaLabel: string;
  ctaHref: string;
  calculator: {
    defaultAmount: string;
    fromAssets: string[];
    toCurrencies: string[];
    ctaLabel: string;
    ctaHref: string;
    note?: string;
  };
}) {
  const rates = useMarketingRates();
  const safe = assets.filter((c) => /^[A-Za-z0-9]{1,16}$/.test(c));
  const preferred = (calculator.toCurrencies?.[0] === "NGN" ? "NGN" : "GHS") as FiatQuote;
  const [fiat, setFiat] = useState<FiatQuote>(preferred);

  return (
    <>
      <div className="row between" style={{ marginBottom: 12 }}>
        <p className="muted small" style={{ margin: 0 }}>
          Quotes for Ghana (Cedis) and Nigeria (Naira)
        </p>
        <div className="seg" role="group" aria-label="Quote currency">
          <button
            type="button"
            className={fiat === "GHS" ? "on" : undefined}
            onClick={() => setFiat("GHS")}
          >
            Cedis (GHS)
          </button>
          <button
            type="button"
            className={fiat === "NGN" ? "on" : undefined}
            onClick={() => setFiat("NGN")}
          >
            Naira (NGN)
          </button>
        </div>
      </div>
      <div className="tablewrap rise-in">
        <table>
          <thead>
            <tr>
              <th>Asset</th>
              <th className="n">We buy ({fiat})</th>
              <th className="n">We sell ({fiat})</th>
              <th className="n">24h</th>
              <th className="n">Trade</th>
            </tr>
          </thead>
          <tbody>
            {safe.map((c) => {
              const buy = assetSellFiat(rates, c, fiat);
              const sell = assetBuyFiat(rates, c, fiat);
              const ch = assetChange(rates, c);
              const chClass = ch > 0 ? "up" : ch < 0 ? "down" : "muted";
              return (
                <tr key={c} className="rate-row">
                  <td data-l="Asset">
                    <div className="cellu">
                      <span className={coinClass(c)}>{coinGlyph(c)}</span>
                      <div>
                        <b>{c}</b>
                        <span>
                          {c}/{fiat}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="n rate-flash" data-l={`We buy (${fiat})`}>
                    {fmtFiat(fiat, buy || 1)}
                  </td>
                  <td className="n rate-flash" data-l={`We sell (${fiat})`}>
                    {fmtFiat(fiat, sell || 1)}
                  </td>
                  <td className={`n ${chClass}`} data-l="24h">
                    {fmtPct(ch)}
                  </td>
                  <td className="n">
                    <Link className="btn btn-sm btn-gradient" href={safeCmsHref(ctaHref)}>
                      {ctaLabel}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="small muted" style={{ margin: "10px 16px 14px" }}>
          Live mid + admin markup · {fiat === "GHS" ? "Cedis" : "Naira"} · {rates.source} ·{" "}
          {new Date(rates.updatedAt).toLocaleTimeString()}
        </p>
      </div>
      <RateCalculator
        compact
        fromAssets={calculator.fromAssets}
        toCurrencies={
          fiat === "GHS"
            ? ["GHS", "NGN", ...(calculator.toCurrencies ?? []).filter((c) => c !== "GHS" && c !== "NGN")]
            : ["NGN", "GHS", ...(calculator.toCurrencies ?? []).filter((c) => c !== "GHS" && c !== "NGN")]
        }
        defaultAmount={calculator.defaultAmount}
        ctaLabel={calculator.ctaLabel}
        ctaHref={calculator.ctaHref}
        note={calculator.note}
      />
    </>
  );
}
