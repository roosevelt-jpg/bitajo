"use client";

import Link from "next/link";
import { RateCalculator } from "@/components/cms/RateCalculator";
import { fmtNgn } from "@/lib/marketing-rates";
import { safeCmsHref } from "@/lib/cms/safe-href";
import {
  assetBuyNgn,
  assetChange,
  assetSellNgn,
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

  return (
    <>
      <div className="tablewrap rise-in">
        <table>
          <thead>
            <tr>
              <th>Asset</th>
              <th className="n">We buy at</th>
              <th className="n">We sell at</th>
              <th className="n">24h</th>
              <th className="n">Trade</th>
            </tr>
          </thead>
          <tbody>
            {safe.map((c) => {
              const buy = assetSellNgn(rates, c);
              const sell = assetBuyNgn(rates, c);
              const ch = assetChange(rates, c);
              const chClass = ch > 0 ? "up" : ch < 0 ? "down" : "muted";
              return (
                <tr key={c} className="rate-row">
                  <td data-l="Asset">
                    <div className="cellu">
                      <span className={coinClass(c)}>{coinGlyph(c)}</span>
                      <div>
                        <b>{c}</b>
                        <span>{c}</span>
                      </div>
                    </div>
                  </td>
                  <td className="n rate-flash" data-l="We buy at">
                    {fmtNgn(buy || 1)}
                  </td>
                  <td className="n rate-flash" data-l="We sell at">
                    {fmtNgn(sell || 1)}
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
          Live mid + your admin markup · {rates.source} ·{" "}
          {new Date(rates.updatedAt).toLocaleTimeString()}
        </p>
      </div>
      <RateCalculator
        compact
        fromAssets={calculator.fromAssets}
        toCurrencies={calculator.toCurrencies}
        defaultAmount={calculator.defaultAmount}
        ctaLabel={calculator.ctaLabel}
        ctaHref={calculator.ctaHref}
        note={calculator.note}
      />
    </>
  );
}
