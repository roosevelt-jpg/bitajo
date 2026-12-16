"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";
import { billerLogo } from "@/components/ui/BrandLogo";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { currencySymbol } from "@/lib/currency-display";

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
  const [country, setCountry] = useState<"NG" | "GH">("GH");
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
      setCountry((data.countryCode as "NG" | "GH") || loadCountry() || "GH");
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
    setCountry(loadCountry() ?? "GH");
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
  const byCategory = billers.reduce<Record<string, Biller[]>>((acc, b) => {
    (acc[b.category] ??= []).push(b);
    return acc;
  }, {});

  return (
    <AppShell country={country} title="Bills">
      <div className="pagettl">
        <div>
          <h1>Bills and airtime</h1>
          <p>
            Top up airtime and data, pay electricity and cable with your {currencySymbol(fiat)} wallet.
            Pick a biller, enter the meter or phone number, and confirm the amount before you pay.
          </p>
        </div>
      </div>

      <div className="card soft" style={{ marginBottom: 12 }}>
        <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
          <span className="pill brand">Airtime</span>
          <span className="pill brand">Data</span>
          <span className="pill brand">Electricity</span>
          <span className="pill brand">Cable</span>
          <span className="small muted" style={{ marginLeft: "auto" }}>
            Settles in {currencySymbol(fiat)} · <CountryFlag currency={fiat} /> {country}
          </span>
        </div>
      </div>

      {loading ? <LoadingBlock label="Loading billers…" /> : null}

      {!loading && billers.length === 0 ? (
        <StatusMessage kind="error">
          {error ?? "Billers unavailable. Live Flutterwave catalog did not load."}
        </StatusMessage>
      ) : null}

      {!loading && billers.length > 0 ? (
        <div className="panel2">
          <div className="stackv">
            {Object.entries(byCategory).map(([cat, items]) => (
              <div key={cat} className="card">
                <h3 style={{ textTransform: "capitalize" }}>{cat}</h3>
                <div className="list" style={{ marginTop: 6 }}>
                  {items.map((b) => (
                    <button
                      key={b.billerId}
                      type="button"
                      className="li"
                      onClick={() => setBillerId(b.billerId)}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        font: "inherit",
                        color: "inherit",
                        background: billerId === b.billerId ? "var(--brand-soft)" : "transparent",
                        border: 0,
                        cursor: "pointer",
                        borderRadius: 12,
                      }}
                    >
                      {billerLogo(b.name)}
                      <div className="grow">
                        <div className="t">{b.name}</div>
                        <div className="s" style={{ textTransform: "capitalize" }}>{b.category}</div>
                      </div>
                      {billerId === b.billerId ? <span className="pill brand">Selected</span> : null}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form
            className="flow"
            style={{ margin: 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              void pay();
            }}
          >
            <h3>Pay {selected?.name ?? "biller"}</h3>
            {selected ? (
              <p className="small muted">
                Range {currencySymbol(fiat)}
                {formatMinor(selected.minAmountMinor, fiat)}–{currencySymbol(fiat)}
                {formatMinor(selected.maxAmountMinor, fiat)}
              </p>
            ) : null}
            <label className="f">
              Meter / phone / smartcard
              <input
                value={customerRef}
                onChange={(e) => setCustomerRef(e.target.value)}
                placeholder="Customer reference"
              />
            </label>
            <label className="f">
              Amount ({currencySymbol(fiat)})
              <input
                type="number"
                min={0}
                step={0.01}
                value={amountMajor}
                onChange={(e) => setAmountMajor(e.target.value)}
                required
              />
            </label>
            <p className="small muted">
              Payments are final once the biller accepts them. Keep the receipt from Transactions if you need support.
            </p>
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? "Paying…" : "Pay bill"}
            </button>
            {receipt ? <SuccessMark label={receipt} /> : null}
          </form>
        </div>
      ) : null}

      {error && billers.length > 0 ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
