"use client";

import { useEffect, useState } from "react";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";

export default function ConvertPage() {
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [seconds, setSeconds] = useState(20);

  useEffect(() => setCountry(loadCountry() ?? "NG"), []);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => (s <= 0 ? 20 : s - 1)), 1000);
    return () => window.clearInterval(id);
  }, []);

  const fiat = country === "NG" ? "NGN" : "GHS";

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise" style={{ maxWidth: 560, display: "grid", gap: "1rem", paddingBottom: "3rem" }}>
        <h1 style={{ marginBottom: 0 }}>Convert</h1>
        <p className="muted">Quoted buy/sell for BTC, USDT, USDC ↔ {fiat}. Quotes expire in {seconds}s.</p>

        <div
          className="panel"
          style={{
            display: "grid",
            gap: "1rem",
            outline: "2px solid rgba(61,220,151,0.25)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>USDT → {fiat}</strong>
            <span
              className="cta-pulse"
              style={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                border: "2px solid var(--mint)",
                display: "grid",
                placeItems: "center",
                fontSize: "0.85rem",
                color: "var(--mint)",
              }}
            >
              {seconds}
            </span>
          </div>
          <div className="field">
            <label htmlFor="from">You pay (USDT minor units UI later)</label>
            <input id="from" placeholder="100" />
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Indicative rate shown after API quote (`POST /v1/convert/quote`).
          </p>
          <button className="btn" type="button">
            Lock quote
          </button>
        </div>
      </section>
    </main>
  );
}
