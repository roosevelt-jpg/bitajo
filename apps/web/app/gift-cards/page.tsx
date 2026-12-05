"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

const BRANDS = ["Amazon", "Apple", "Google Play", "Steam", "Xbox", "Nike"];

export default function GiftCardsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [brand, setBrand] = useState(BRANDS[0]!);
  const [faceUsd, setFaceUsd] = useState("50");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [buyMsg, setBuyMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const settle = country === "NG" ? "NGN" : "GHS";

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  async function sell() {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const faceValueMinor = String(Math.round(Number(faceUsd) * 100));
      const res = await api.giftCardSell({
        userId,
        brand,
        faceValueMinor,
        codeOrImageRef: code || `CODE-${Date.now()}`,
        idempotencyKey: `gc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      const o = res.order;
      setResult(
        `${o.brand} · ${o.status}` +
          (o.settlementMinor !== "0"
            ? ` · ${formatMinor(o.settlementMinor, o.settlementAsset)} ${o.settlementAsset}`
            : "") +
          (o.fraudDecision ? ` · fraud: ${o.fraudDecision}` : ""),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sell failed");
    } finally {
      setBusy(false);
    }
  }

  async function buyStub() {
    const userId = loadUserId();
    if (!userId) return;
    setBuyMsg(null);
    try {
      const res = await api.giftCardBuyStub({
        userId,
        brand,
        faceValueMinor: "2500",
        idempotencyKey: `gcbuy-${Date.now()}`,
      });
      setBuyMsg(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Buy stub failed");
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Gift cards"
          subtitle={`Sell-first → settle to ${settle}. Tip: codes with “review” or “fraud” hit the queue.`}
          country={country}
        />

        <div className="panel stack">
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Brand</span>
            <select value={brand} onChange={(e) => setBrand(e.target.value)}>
              {BRANDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Face value (USD)</span>
            <input
              type="number"
              min={1}
              step={1}
              value={faceUsd}
              onChange={(e) => setFaceUsd(e.target.value)}
            />
          </label>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Code / image ref</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="AMZN-XXXX or review-me"
            />
          </label>
          <button type="button" className="btn" disabled={busy} onClick={() => void sell()}>
            {busy ? "Submitting…" : "Sell gift card"}
          </button>
        </div>

        <div className="panel stack">
          <strong>Buy (stub)</strong>
          <p className="muted" style={{ margin: 0 }}>
            Buy is optional in Phase 2 — sell is the revenue path.
          </p>
          <button type="button" className="btn btn-ghost" onClick={() => void buyStub()}>
            Try buy stub
          </button>
          {buyMsg ? <StatusMessage kind="info">{buyMsg}</StatusMessage> : null}
        </div>

        {result ? <SuccessMark label={result} /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
