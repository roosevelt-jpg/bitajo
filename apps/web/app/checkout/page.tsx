"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function CheckoutMerchantPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [amount, setAmount] = useState("25");
  const [asset, setAsset] = useState("USD");
  const [description, setDescription] = useState("Demo purchase");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [widgetUrl, setWidgetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  async function create() {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.createCheckout({
        merchantUserId: userId,
        assetCode: asset,
        amountMinor: String(Math.round(Number(amount) * 100)),
        description,
        idempotencyKey: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      setSessionId(res.session.id);
      setWidgetUrl(res.widgetUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Checkout"
          subtitle="Create a merchant payment session (widget)."
          country={country}
        />

        <div className="panel stack">
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Asset</span>
            <select value={asset} onChange={(e) => setAsset(e.target.value)}>
              <option value="USD">USD</option>
              <option value="NGN">NGN</option>
              <option value="GHS">GHS</option>
              <option value="USDT">USDT</option>
            </select>
          </label>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Amount</span>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Description</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <button type="button" className="btn" disabled={busy} onClick={() => void create()}>
            Create session
          </button>
        </div>

        {sessionId && widgetUrl ? (
          <SuccessMark
            label={`Session ${sessionId.slice(0, 10)}… · ${formatMinor(String(Math.round(Number(amount) * 100)), asset)} ${asset}`}
          />
        ) : null}
        {sessionId ? (
          <Link className="btn btn-ghost" href={`/checkout/${sessionId}`}>
            Open payer widget
          </Link>
        ) : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
