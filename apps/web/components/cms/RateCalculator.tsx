"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { safeCmsHref } from "@/lib/cms/safe-href";
import { fmtNgn } from "@/lib/marketing-rates";
import {
  assetNgn,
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
  const [to, setTo] = useState(toCurrencies[0] ?? "NGN");
  const [pulse, setPulse] = useState(false);

  const { out, rateLine, live, outRaw } = useMemo(() => {
    const amt = Number(amount) || 0;
    const usdPx = assetUsd(rates, from) || 1;
    // Customer sends crypto → receives fiat: our buy (sell-side for them).
    const payNgn = assetSellNgn(rates, from) || assetNgn(rates, from);
    const usd = usdPx * amt;
    let outVal = usd;
    if (to === "NGN") outVal = payNgn * amt;
    else if (to === "GHS") outVal = usd * (rates.usdGhsSell ?? rates.usdGhs);
    else if (to === "KES") outVal = usd * 129;
    else if (to === "USD") outVal = usd;

    const rate =
      to === "USD"
        ? `1 ${from} ≈ $${usdPx.toLocaleString("en-US", { maximumFractionDigits: 4 })}`
        : to === "GHS"
          ? `1 ${from} ≈ GH₵${(usdPx * (rates.usdGhsSell ?? rates.usdGhs)).toLocaleString("en-US", { maximumFractionDigits: 2 })}`
          : to === "KES"
            ? `1 ${from} ≈ KSh${(usdPx * 129).toLocaleString("en-US", { maximumFractionDigits: 2 })}`
            : `1 ${from} ≈ ${fmtNgn(payNgn)}`;

    const formatted =
      to === "USD"
        ? `$${outVal.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
        : to === "GHS"
          ? `GH₵${outVal.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
          : to === "KES"
            ? `KSh${outVal.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
            : fmtNgn(outVal);

    return {
      out: formatted,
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
