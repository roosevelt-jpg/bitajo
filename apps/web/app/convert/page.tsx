"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function ConvertPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [amount, setAmount] = useState("10");
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [toAmount, setToAmount] = useState<string | null>(null);
  const [fromAmount, setFromAmount] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(20);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const fiat = country === "NG" ? "NGN" : "GHS";
  const pair = `USDT/${fiat}`;

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  useEffect(() => {
    if (!quoteId || seconds <= 0) return;
    const id = window.setInterval(() => setSeconds((s) => (s <= 0 ? 0 : s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [quoteId, seconds]);

  async function lockQuote() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    setReceipt(null);
    setPending(true);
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
      setFromAmount(q.fromAmountMinor);
      setSeconds(q.ttlSeconds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Quote failed");
    } finally {
      setPending(false);
    }
  }

  async function accept() {
    const userId = loadUserId();
    if (!userId || !quoteId) return;
    setError(null);
    setPending(true);
    try {
      const res = await api.acceptQuote({ userId, quoteId });
      setReceipt(
        `${res.pair} settled · ${formatMinor(res.fromAmountMinor, "USDT")} USDT → ${formatMinor(
          res.toAmountMinor,
          fiat,
        )} ${fiat}`,
      );
      setQuoteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Accept failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Convert"
          subtitle={`Quoted USDT → ${fiat} with firm TTL and ledger settlement.`}
          country={country}
        />

        {receipt ? (
          <div className="panel stack">
            <SuccessMark label="Convert complete" />
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              {receipt}
            </p>
            <button className="btn btn-ghost btn-block" type="button" onClick={() => setReceipt(null)}>
              New convert
            </button>
          </div>
        ) : (
          <div
            className="panel stack"
            style={{ outline: "2px solid rgba(61,220,151,0.22)" }}
          >
            <div className="row">
              <strong>USDT → {fiat}</strong>
              <span
                className={quoteId ? "cta-pulse" : undefined}
                aria-live="polite"
                aria-label={quoteId ? `Quote expires in ${seconds} seconds` : "No active quote"}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  border: "2px solid var(--mint)",
                  display: "grid",
                  placeItems: "center",
                  fontSize: "0.85rem",
                  color: "var(--mint)",
                }}
              >
                {quoteId ? seconds : "—"}
              </span>
            </div>
            <div className="field">
              <label htmlFor="from">You sell (USDT)</label>
              <input
                id="from"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            {toAmount && fromAmount ? (
              <p className="muted" style={{ margin: 0 }}>
                You receive {formatMinor(toAmount, fiat)} {fiat} for{" "}
                {formatMinor(fromAmount, "USDT")} USDT
              </p>
            ) : null}
            {quoteId && seconds <= 0 ? (
              <StatusMessage kind="error">Quote expired — lock a new one.</StatusMessage>
            ) : null}
            <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
              <button className="btn" type="button" disabled={pending} onClick={() => void lockQuote()}>
                {pending ? "Quoting…" : "Lock quote"}
              </button>
              <button
                className="btn btn-ghost"
                type="button"
                disabled={!quoteId || seconds <= 0 || pending}
                onClick={() => void accept()}
              >
                Accept
              </button>
            </div>
          </div>
        )}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
