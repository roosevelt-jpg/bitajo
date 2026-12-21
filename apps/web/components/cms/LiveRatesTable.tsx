"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { RateCalculator } from "@/components/cms/RateCalculator";
import { CoinBadge } from "@/components/ui/CoinBadge";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { fmtFiat, ratesAreLive } from "@/lib/marketing-rates";
import { safeCmsHref } from "@/lib/cms/safe-href";
import {
  assetBuyFiat,
  assetChange,
  assetSellFiat,
  displayConfig,
  enabledCorridorCodes,
  useMarketingRates,
} from "@/lib/use-marketing-rates";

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
  const live = ratesAreLive(rates);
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
  const pairsRef = useRef<HTMLDivElement>(null);
  const calcRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pairs = pairsRef.current;
    const calc = calcRef.current;
    if (!pairs || !calc || !calculator) return;
    const sync = () => {
      if (window.innerWidth <= 1100) {
        pairs.style.height = "";
        return;
      }
      pairs.style.height = `${Math.round(calc.getBoundingClientRect().height)}px`;
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(calc);
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, [calculator, activeFiat, safe.length, live]);

  return (
    <>
      <div className="rates-pairs" ref={pairsRef}>
      <div className="row between rates-pairs-toolbar">
        <p className="muted small" style={{ margin: 0 }}>
          Prices include our fee. Quotes refresh from live markets.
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
      {!live ? (
        <p className="muted" role="status">
          {rates.message ?? "Live rates unavailable. CoinGecko did not return quotes."}
        </p>
      ) : null}
      <div className="tablewrap rise-in">
        <table className="stack">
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
                      <CoinBadge symbol={c} />
                      <div>
                        <b>{c}</b>
                        <span>
                          {c}/{activeFiat}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="n rate-flash" data-l={`We buy (${activeFiat})`}>
                    {fmtFiat(activeFiat, buy, display, rates.corridors)}
                  </td>
                  <td className="n rate-flash" data-l={`We sell (${activeFiat})`}>
                    {fmtFiat(activeFiat, sell, display, rates.corridors)}
                  </td>
                  <td className={`n ${chClass}`} data-l="24h">
                    {fmtPct(ch)}
                  </td>
                  <td className="n" data-l="Trade">
                    <Link className="btn btn-sm btn-ghost" href={safeCmsHref(ctaHref)}>
                      {ctaLabel}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
        <p className="small muted rates-pairs-source">
          {corridorMeta?.country ? `${corridorMeta.country} · ` : ""}
          {corridorMeta?.label ?? activeFiat} · {live ? rates.source : "unavailable"} ·{" "}
          {new Date(rates.updatedAt).toLocaleTimeString()}
        </p>
      </div>
      {calculator ? (
        <div className="rates-calc" ref={calcRef}>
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
