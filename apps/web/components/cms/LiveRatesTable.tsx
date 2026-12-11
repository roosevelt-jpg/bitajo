"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RateCalculator } from "@/components/cms/RateCalculator";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { fmtFiat } from "@/lib/marketing-rates";
import { safeCmsHref } from "@/lib/cms/safe-href";
import {
  assetBuyFiat,
  assetChange,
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

function fmtPct(n: number) {
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

export function LiveRatesTable({
  assets,
  ctaLabel,
  ctaHref,
  quoteCurrencies,
  calculator,
}: {
  assets?: string[];
  ctaLabel: string;
  ctaHref: string;
  quoteCurrencies?: string[];
  calculator?: {
    defaultAmount?: string;
    fromAssets?: string[];
    toCurrencies?: string[];
    ctaLabel: string;
    ctaHref: string;
    note?: string;
  };
}) {
  const rates = useMarketingRates();
  const display = displayConfig(rates);
  const corridors = (
    quoteCurrencies?.length ? quoteCurrencies : enabledCorridorCodes(rates)
  ).filter((c) => /^[A-Za-z]{2,8}$/.test(c));
  const safe = (assets?.length ? assets : display.tickerAssets).filter((c) =>
    /^[A-Za-z0-9]{1,16}$/.test(c),
  );

  const initialFiat =
    corridors.find((c) => c === display.defaultQuote) ?? corridors[0] ?? display.defaultQuote;
  const [fiat, setFiat] = useState(initialFiat);
  const activeFiat = corridors.includes(fiat) ? fiat : initialFiat;

  const calcTo = useMemo(() => {
    // Always include live enabled corridors; CMS seed lists may lag new countries.
    const seedExtras = calculator?.toCurrencies ?? display.calculatorExtraTo ?? ["USD"];
    const merged = [
      activeFiat,
      ...corridors.filter((c) => c !== activeFiat),
      ...seedExtras.filter((c) => c !== activeFiat && !corridors.includes(c)),
    ];
    return [...new Set(merged.filter((c) => /^[A-Za-z]{2,8}$/.test(c)))];
  }, [activeFiat, calculator?.toCurrencies, corridors, display.calculatorExtraTo]);

  const corridorMeta = rates.corridors?.find((c) => c.code === activeFiat);

  return (
    <>
      <div className="row between" style={{ marginBottom: 12 }}>
        <p className="muted small" style={{ margin: 0 }}>
          Switch corridors anytime from Admin → Pricing &amp; corridors
        </p>
        {corridors.length > 1 ? (
          <div className="seg" role="group" aria-label="Quote corridor">
            {corridors.map((code) => {
              const meta = rates.corridors?.find((c) => c.code === code);
              return (
                <button
                  key={code}
                  type="button"
                  className={activeFiat === code ? "on" : undefined}
                  onClick={() => setFiat(code)}
                >
                  <CountryFlag
                    iso={meta?.countryCode}
                    country={meta?.country}
                    currency={code}
                  />
                  {meta?.label ?? display.currencyLabels[code] ?? code}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      <div className="tablewrap rise-in">
        <table>
          <thead>
            <tr>
              <th>Asset</th>
              <th className="n">We buy ({activeFiat})</th>
              <th className="n">We sell ({activeFiat})</th>
              <th className="n">24h</th>
              <th className="n">Trade</th>
            </tr>
          </thead>
          <tbody>
            {safe.map((c) => {
              const buy = assetSellFiat(rates, c, activeFiat);
              const sell = assetBuyFiat(rates, c, activeFiat);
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
                          {c}/{activeFiat}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="n rate-flash" data-l={`We buy (${activeFiat})`}>
                    {fmtFiat(activeFiat, buy || 1, display, rates.corridors)}
                  </td>
                  <td className="n rate-flash" data-l={`We sell (${activeFiat})`}>
                    {fmtFiat(activeFiat, sell || 1, display, rates.corridors)}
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
          {corridorMeta?.country ? `${corridorMeta.country} · ` : ""}
          {corridorMeta?.label ?? activeFiat} · {rates.source} ·{" "}
          {new Date(rates.updatedAt).toLocaleTimeString()}
        </p>
      </div>
      {calculator ? (
        <div style={{ marginTop: 16, maxWidth: 420 }}>
          <RateCalculator
            compact
            fromAssets={calculator.fromAssets ?? display.calculatorFromAssets}
            toCurrencies={calcTo}
            defaultAmount={calculator.defaultAmount ?? display.calculatorDefaultAmount}
            ctaLabel={calculator.ctaLabel}
            ctaHref={calculator.ctaHref}
            note={calculator.note}
          />
        </div>
      ) : null}
    </>
  );
}
