"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";

export default function WithdrawPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [enquiryName, setEnquiryName] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fiat = country === "NG" ? "NGN" : "GHS";

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  async function onEnquire() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    try {
      const res = await api.nameEnquiry({ userId, bankCode, accountNumber });
      setEnquiryName(res.accountName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Name enquiry failed");
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    setMessage(null);
    const scale = ASSET_SCALE[fiat];
    const amountMinor = BigInt(Math.round(Number(amount) * 10 ** scale)).toString();
    try {
      const res = await api.payout({
        userId,
        amountMinor,
        bankCode,
        accountNumber,
        idempotencyKey: `web-po-${Date.now()}`,
      });
      setMessage(`Payout ${res.payout.status}${res.duplicate ? " (idempotent replay)" : ""}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payout failed");
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section
        className="rise"
        style={{ maxWidth: 560, display: "grid", gap: "1rem", paddingBottom: "3rem" }}
      >
        <h1 style={{ marginBottom: 0 }}>Withdraw</h1>
        <p className="muted">
          Local {fiat} bank payout with name enquiry. Step-up MFA required for high-risk amounts.
        </p>
        <form className="panel" style={{ display: "grid", gap: "1rem" }} onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="bank">Bank code</label>
            <input
              id="bank"
              placeholder={country === "NG" ? "058" : "GCB"}
              value={bankCode}
              onChange={(e) => setBankCode(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="acct">Account number</label>
            <input
              id="acct"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              required
            />
          </div>
          <button className="btn btn-ghost" type="button" onClick={() => void onEnquire()}>
            Name enquiry
          </button>
          {enquiryName ? (
            <p className="muted" style={{ margin: 0 }}>
              Beneficiary: {enquiryName}
            </p>
          ) : null}
          <div className="field">
            <label htmlFor="amount">Amount ({fiat})</label>
            <input
              id="amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <button className="btn" type="submit">
            Withdraw
          </button>
        </form>
        {message ? <p style={{ color: "var(--mint)" }}>{message}</p> : null}
        {error ? <p style={{ color: "var(--danger)" }}>{error}</p> : null}
      </section>
    </main>
  );
}
