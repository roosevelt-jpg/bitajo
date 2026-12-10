"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SAMPLE_NGN, SAMPLE_PX } from "@/lib/cms/samples";
import { safeCmsHref } from "@/lib/cms/safe-href";

function fmtNgn(n: number) {
  return `₦${n.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
}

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
  const [amount, setAmount] = useState(defaultAmount);
  const [from, setFrom] = useState(fromAssets[0] ?? "USDT");
  const [to, setTo] = useState(toCurrencies[0] ?? "NGN");

  const { out, rateLine } = useMemo(() => {
    const amt = Number(amount) || 0;
    const usd = (SAMPLE_PX[from] ?? 1) * amt;
    const outVal =
      to === "USD" ? usd : to === "GHS" ? usd * 15.2 : to === "KES" ? usd * 129 : usd * SAMPLE_NGN;
    const rate =
      to === "USD"
        ? `1 ${from} ≈ $${SAMPLE_PX[from] ?? 1}`
        : `1 ${from} ≈ ${fmtNgn((SAMPLE_PX[from] ?? 1) * SAMPLE_NGN)} (sample)`;
    const formatted =
      to === "USD"
        ? `$${outVal.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
        : to === "GHS"
          ? `GH₵${outVal.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
          : to === "KES"
            ? `KSh${outVal.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
            : fmtNgn(outVal);
    return { out: formatted, rateLine: rate };
  }, [amount, from, to]);

  return (
    <form className="calc" onSubmit={(e) => e.preventDefault()}>
      <div className="row between">
        <h3>{compact ? "Convert" : "Rate calculator"}</h3>
        <span className="pill up">Live</span>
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
        <div className="card soft" style={{ padding: 16 }}>
          <div className="small muted">They get</div>
          <div className="big num">{out}</div>
          <div className="small muted">{rateLine}</div>
        </div>
        <Link className="btn btn-primary btn-block" href={safeCmsHref(ctaHref)} style={{ minHeight: 52 }}>
          {ctaLabel}
        </Link>
        {note ? <p className="note">{note}</p> : null}
      </div>
    </form>
  );
}
