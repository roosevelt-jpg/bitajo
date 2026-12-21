"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CountryFlag, flagEmoji, resolveCountryIso } from "@/components/ui/CountryFlag";
import { safeCmsHref } from "@/lib/cms/safe-href";
import { fmtFiat, ratesAreLive } from "@/lib/marketing-rates";
import {
  assetSellFiat,
  displayConfig,
  enabledCorridorCodes,
  useMarketingRates,
} from "@/lib/use-marketing-rates";

function currencyOptionLabel(
  code: string,
  corridors: Array<{ code: string; country?: string; countryCode?: string; label?: string }>,
  labels: Record<string, string>,
) {
  const meta = corridors.find((c) => c.code === code);
  const iso =
    resolveCountryIso(meta?.countryCode) ??
    resolveCountryIso(meta?.country) ??
    resolveCountryIso(code);
  const flag = iso ? flagEmoji(iso) : "";
  const name = meta?.label ?? labels[code] ?? code;
  return flag ? `${flag} ${name}` : name;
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
  fromAssets?: string[];
  toCurrencies?: string[];
  defaultAmount?: string;
  ctaLabel: string;
  ctaHref: string;
  note?: string;
  compact?: boolean;
}) {
  const rates = useMarketingRates();
  const display = displayConfig(rates);
  const fromList = fromAssets?.length ? fromAssets : display.calculatorFromAssets;
  const liveCorridors = enabledCorridorCodes(rates);
  const toList = [
    ...new Set(
      [
        ...liveCorridors,
        ...(toCurrencies ?? []),
        ...(display.calculatorToCurrencies ?? []),
        ...(display.calculatorExtraTo ?? ["USD"]),
        display.defaultQuote,
      ].filter((c) => /^[A-Za-z]{2,8}$/.test(c)),
    ),
  ];
  const amountDefault = defaultAmount ?? display.calculatorDefaultAmount;

  const [amount, setAmount] = useState(amountDefault);
  const [from, setFrom] = useState(fromList[0] ?? "USDT");
  const preferredTo =
    (display.defaultQuote && toList.includes(display.defaultQuote)
      ? display.defaultQuote
      : toList[0]) ?? display.defaultQuote;
  const [to, setTo] = useState(preferredTo);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    const next =
      display.defaultQuote && toList.includes(display.defaultQuote)
        ? display.defaultQuote
        : toList[0];
    if (next && next !== to) setTo(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toList[0], display.defaultQuote]);

  useEffect(() => {
    if (!fromList.includes(from) && fromList[0]) setFrom(fromList[0]);
  }, [fromList, from]);

  useEffect(() => {
    if (!toList.includes(to) && toList[0]) setTo(toList[0]);
  }, [toList, to]);

  const { out, rateLine, live, outRaw } = useMemo(() => {
    const amt = Number(amount) || 0;
    const unit = assetSellFiat(rates, from, to);
    const outVal = unit * amt;
    return {
      out: fmtFiat(to, outVal, display, rates.corridors),
      rateLine: `1 ${from} ≈ ${fmtFiat(to, unit || 0, display, rates.corridors)}`,
      live: ratesAreLive(rates),
      outRaw: outVal,
    };
  }, [amount, from, to, rates, display]);

  useEffect(() => {
    setPulse(true);
    const t = window.setTimeout(() => setPulse(false), 450);
    return () => window.clearTimeout(t);
  }, [outRaw, rates.updatedAt]);

  const toMeta = rates.corridors?.find((c) => c.code === to);

  return (
    <form className="calc rise-in" onSubmit={(e) => e.preventDefault()}>
      <div className="row between">
        <h3>{compact ? "Convert" : "Rate calculator"}</h3>
        <span className={`pill ${live ? "up live-pill" : ""}`}>
          {live ? `Live · ${new Date(rates.updatedAt ?? Date.now()).toLocaleTimeString()}` : "Unavailable"}
        </span>
      </div>
      <div className="stackv" style={{ marginTop: 12 }}>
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
                aria-label="Send asset"
              >
                {fromList.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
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
              <CountryFlag
                iso={toMeta?.countryCode}
                country={toMeta?.country}
                currency={to}
                title={toMeta?.country ?? to}
              />
              <select
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="calc-select"
                aria-label="Receive currency"
              >
                {toList.map((a) => (
                  <option key={a} value={a}>
                    {currencyOptionLabel(a, rates.corridors ?? [], display.currencyLabels)}
                  </option>
                ))}
              </select>
            </span>
          </div>
        </label>
        <div className={`card soft convert-result ${pulse ? "pulse" : ""}`}>
          <div className="small muted">They get</div>
          <div className="big num rate-flash">{live ? out : "—"}</div>
          <div className="small muted">
            {live ? rateLine : (rates.message ?? "Live rates unavailable")}
          </div>
        </div>
        <Link className="btn btn-primary btn-block" href={safeCmsHref(ctaHref)}>
          {ctaLabel}
        </Link>
        {note ? <p className="note">{note}</p> : null}
      </div>
    </form>
  );
}
