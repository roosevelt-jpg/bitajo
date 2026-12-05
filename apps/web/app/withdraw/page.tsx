"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function WithdrawPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [enquiryName, setEnquiryName] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fiat = country === "NG" ? "NGN" : "GHS";

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  async function onEnquire() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    setPending(true);
    try {
      const res = await api.nameEnquiry({ userId, bankCode, accountNumber });
      setEnquiryName(res.accountName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Name enquiry failed");
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    setReceipt(null);
    setPending(true);
    const scale = ASSET_SCALE[fiat];
    const amountMinor = BigInt(Math.round(Number(amount) * 10 ** scale)).toString();
    try {
      const res = await api.payout({
        userId,
        amountMinor,
        bankCode,
        accountNumber,
        pin,
        idempotencyKey: `web-po-${Date.now()}`,
      });
      setReceipt(
        `${res.payout.id} · ${formatMinor(res.payout.amountMinor, fiat)} ${fiat} · ${res.payout.status}${
          res.duplicate ? " (replay)" : ""
        }`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payout failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Withdraw"
          subtitle={`Send ${fiat} to a local bank with name enquiry.`}
          country={country}
        />

        {receipt ? (
          <div className="panel stack">
            <SuccessMark label="Payout submitted" />
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              {receipt}
            </p>
            <button className="btn btn-ghost btn-block" type="button" onClick={() => setReceipt(null)}>
              New withdrawal
            </button>
          </div>
        ) : (
          <form className="panel stack" onSubmit={onSubmit}>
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
            <button
              className="btn btn-ghost"
              type="button"
              disabled={pending || !bankCode || !accountNumber}
              onClick={() => void onEnquire()}
            >
              Name enquiry
            </button>
            {enquiryName ? (
              <StatusMessage kind="info">Beneficiary: {enquiryName}</StatusMessage>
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
            <div className="field">
              <label htmlFor="pin">Transaction PIN</label>
              <input
                id="pin"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
            </div>
            <button
              className="btn btn-block"
              type="submit"
              disabled={pending || pin.length !== 6}
            >
              {pending ? "Submitting…" : "Withdraw"}
            </button>
          </form>
        )}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
