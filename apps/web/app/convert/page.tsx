"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";

export default function ConvertPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [amount, setAmount] = useState("10");
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [toAmount, setToAmount] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(20);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fiat = country === "NG" ? "NGN" : "GHS";
  const pair = `USDT/${fiat}`;

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  useEffect(() => {
    if (!quoteId) return;
    const id = window.setInterval(() => setSeconds((s) => (s <= 0 ? 0 : s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [quoteId]);

  async function lockQuote() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    setMessage(null);
    const scale = ASSET_SCALE.USDT;
    const fromAmountMinor = BigInt(Math.round(Number(amount) * 10 ** scale)).toString();
    try {
      const q = await api.quote({
        userId,
        pair,
        side: "sell",
        fromAmountMinor,
      });
      setQuoteId(q.id);
      setToAmount(q.toAmountMinor);
      setSeconds(q.ttlSeconds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Quote failed");
    }
  }

  async function accept() {
    const userId = loadUserId();
    if (!userId || !quoteId) return;
    setError(null);
    try {
      await api.acceptQuote({ userId, quoteId });
      setMessage("Convert settled on ledger");
      setQuoteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Accept failed");
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section
        className="rise"
        style={{ maxWidth: 560, display: "grid", gap: "1rem", paddingBottom: "3rem" }}
      >
        <h1 style={{ marginBottom: 0 }}>Convert</h1>
        <p className="muted">
          Quoted buy/sell for BTC, USDT, USDC ↔ {fiat}. Firm quote TTL with ledger settlement.
        </p>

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
            <label htmlFor="from">You sell (USDT)</label>
            <input
              id="from"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          {toAmount ? (
            <p className="muted" style={{ margin: 0 }}>
              You receive ≈ {toAmount} {fiat} minor units
            </p>
          ) : null}
          <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
            <button className="btn" type="button" onClick={() => void lockQuote()}>
              Lock quote
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              disabled={!quoteId || seconds <= 0}
              onClick={() => void accept()}
            >
              Accept
            </button>
          </div>
        </div>
        {message ? <p style={{ color: "var(--mint)" }}>{message}</p> : null}
        {error ? <p style={{ color: "var(--danger)" }}>{error}</p> : null}
      </section>
    </main>
  );
}
