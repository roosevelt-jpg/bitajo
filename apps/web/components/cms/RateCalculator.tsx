"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { safeCmsHref } from "@/lib/cms/safe-href";
import { fmtFiat } from "@/lib/marketing-rates";
import {
  assetSellFiat,
  assetSellNgn,
  assetUsd,
  useMarketingRates,
} from "@/lib/use-marketing-rates";

export function RateCalculator({
  fromAssets,
  toCurrencies,
  defaultAmount,
  ctaLabel,
  ctaHref,
  note,
  compact,
}: {
  fromAssets: string[];
  toCurrencies: string[];
  defaultAmount: string;
  ctaLabel: string;
  ctaHref: string;
  note?: string;
  compact?: boolean;
}) {
  const rates = useMarketingRates();
  const [amount, setAmount] = useState(defaultAmount);
  const [from, setFrom] = useState(fromAssets[0] ?? "USDT");
  const [to, setTo] = useState(toCurrencies[0] ?? "GHS");
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (toCurrencies[0] && toCurrencies[0] !== to) {
      setTo(toCurrencies[0]);
    }
    // Only follow preferred corridor from parent (Cedis/Naira toggle).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toCurrencies[0]]);

  const { out, rateLine, live, outRaw } = useMemo(() => {
    const amt = Number(amount) || 0;
    const usdPx = assetUsd(rates, from) || 1;
    const usd = usdPx * amt;
    let outVal = usd;
    let unit = 0;

    if (to === "NGN") {
      unit = assetSellNgn(rates, from) || assetSellFiat(rates, from, "NGN");
      outVal = unit * amt;
    } else if (to === "GHS") {
      unit = assetSellFiat(rates, from, "GHS");
      outVal = unit * amt;
    } else if (to === "KES") {
      unit = usdPx * 129;
      outVal = usd * 129;
    } else if (to === "USD") {
      unit = usdPx;
      outVal = usd;
    }

    const rate =
      to === "USD"
        ? `1 ${from} ≈ $${usdPx.toLocaleString("en-US", { maximumFractionDigits: 4 })}`
        : `1 ${from} ≈ ${fmtFiat(to, unit || outVal / Math.max(amt, 1))}`;

    return {
      out: fmtFiat(to, outVal),
      rateLine: rate,
      live: rates.source === "coingecko",
      outRaw: outVal,
    };
  }, [amount, from, to, rates]);

  useEffect(() => {
    setPulse(true);
    const t = window.setTimeout(() => setPulse(false), 450);
    return () => window.clearTimeout(t);
  }, [outRaw, rates.updatedAt]);

  return (
    <form className="calc rise-in" onSubmit={(e) => e.preventDefault()}>
      <div className="row between">
        <h3 className="gradient-text">{compact ? "Convert" : "Rate calculator"}</h3>
        <span className={`pill ${live ? "up live-pill" : ""}`}>{live ? "Live" : "Cached"}</span>
      </div>
      <div className="stackv" style={{ marginTop: 18 }}>
        <label className="f">
          You send
          <div className="inputgrp">
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <span className="addon">
              <select
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="calc-select"
              >
                {fromAssets.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </span>
          </div>
        </label>
        <label className="f">
          You receive
          <div className="inputgrp">
            <input readOnly tabIndex={-1} value={out} />
            <span className="addon">
              <select
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="calc-select"
              >
                {toCurrencies.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </span>
          </div>
        </label>
        <div className={`card soft convert-result ${pulse ? "pulse" : ""}`} style={{ padding: 16 }}>
          <div className="small muted">They get</div>
          <div className="big num rate-flash">{out}</div>
          <div className="small muted">{rateLine}</div>
        </div>
        <Link
          className="btn btn-gradient btn-block"
          href={safeCmsHref(ctaHref)}
          style={{ minHeight: 52 }}
        >
          {ctaLabel}
        </Link>
        {note ? <p className="note">{note}</p> : null}
      </div>
    </form>
  );
}
