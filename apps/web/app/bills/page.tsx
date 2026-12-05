"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

type Biller = {
  billerId: string;
  name: string;
  category: string;
  assetCode: string;
  minAmountMinor: string;
  maxAmountMinor: string;
};

export default function BillsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [billers, setBillers] = useState<Biller[]>([]);
  const [billerId, setBillerId] = useState("");
  const [customerRef, setCustomerRef] = useState("");
  const [amountMajor, setAmountMajor] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fiat = country === "NG" ? "NGN" : "GHS";

  const load = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const data = await api.billsCatalog(userId);
      setCountry((data.countryCode as "NG" | "GH") || loadCountry() || "NG");
      setBillers(data.billers);
      setBillerId(data.billers[0]?.billerId ?? "");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Catalog failed");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    void load();
  }, [load]);

  async function pay() {
    const userId = loadUserId();
    if (!userId || !billerId) return;
    setBusy(true);
    setError(null);
    setReceipt(null);
    try {
      const amountMinor = String(Math.round(Number(amountMajor) * 100));
      const res = await api.payBill({
        userId,
        billerId,
        customerRef: customerRef || "customer-1",
        amountMinor,
        idempotencyKey: `bill-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      const p = res.payment;
      setReceipt(
        `${p.billerName} · ${formatMinor(p.amountMinor, p.assetCode)} ${p.assetCode} · ${p.status}` +
          (p.token ? ` · token ${p.token}` : ""),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  const selected = billers.find((b) => b.billerId === billerId);

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Bills"
          subtitle={`Airtime, data, electricity, and cable for ${country}.`}
          country={country}
        />

        {loading ? <LoadingBlock label="Loading billers…" /> : null}

        {!loading ? (
          <div className="panel stack">
            <label className="stack" style={{ gap: "0.35rem" }}>
              <span className="muted">Biller</span>
              <select value={billerId} onChange={(e) => setBillerId(e.target.value)}>
                {billers.map((b) => (
                  <option key={b.billerId} value={b.billerId}>
                    {b.name} ({b.category})
                  </option>
                ))}
              </select>
            </label>
            {selected ? (
              <p className="muted" style={{ margin: 0, fontSize: "0.88rem" }}>
                Range {formatMinor(selected.minAmountMinor, fiat)}–
                {formatMinor(selected.maxAmountMinor, fiat)} {fiat}
              </p>
            ) : null}
            <label className="stack" style={{ gap: "0.35rem" }}>
              <span className="muted">Meter / phone / smartcard</span>
              <input
                value={customerRef}
                onChange={(e) => setCustomerRef(e.target.value)}
                placeholder="Customer reference"
              />
            </label>
            <label className="stack" style={{ gap: "0.35rem" }}>
              <span className="muted">Amount ({fiat})</span>
              <input
                type="number"
                min={0}
                step={0.01}
                value={amountMajor}
                onChange={(e) => setAmountMajor(e.target.value)}
              />
            </label>
            <button type="button" className="btn" disabled={busy} onClick={() => void pay()}>
              {busy ? "Paying…" : "Pay bill"}
            </button>
          </div>
        ) : null}

        {receipt ? <SuccessMark label={receipt} /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
