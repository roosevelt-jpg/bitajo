"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";
import { StatusMessage, SuccessMark } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";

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
  const symbol = country === "NG" ? "₦" : "GH₵";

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
    <AppShell country={country} title="Cash out">
      <div className="flow">
        <h1 style={{ fontSize: 32 }}>{t("app.home.cashout")}</h1>
        <p className="muted">Send {fiat} to a local bank with name enquiry.</p>

        {receipt ? (
          <div className="stub">
            <div className="top">
              <span className="stamp">✓</span>
              <SuccessMark label="Payout submitted" />
              <p className="muted" style={{ margin: 0 }}>
                {receipt}
              </p>
            </div>
            <div className="perf" />
            <div className="bot">
              <button className="btn btn-primary btn-block" type="button" onClick={() => setReceipt(null)}>
                New withdrawal
              </button>
            </div>
          </div>
        ) : (
          <form className="stackv" onSubmit={onSubmit}>
            <label className="f">
              Bank code
              <input
                id="bank"
                placeholder={country === "NG" ? "058" : "GCB"}
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value)}
                required
              />
            </label>
            <label className="f">
              Account number
              <input
                id="acct"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                required
              />
              {enquiryName ? <span className="hint up">{enquiryName}</span> : null}
            </label>
            <button
              className="btn btn-ghost btn-sm"
              type="button"
              disabled={pending || !bankCode || !accountNumber}
              onClick={() => void onEnquire()}
            >
              Name enquiry
            </button>
            <label className="f">
              Amount
              <div className="inputgrp">
                <span className="addon">{symbol}</span>
                <input
                  id="amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </label>
            <label className="f">
              Transaction PIN
              <input
                id="pin"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
            </label>
            <div className="card soft kv">
              <div>
                <span>Fee</span>
                <b className="num">Partner schedule</b>
              </div>
              <div>
                <span>Arrives</span>
                <b>About 5 minutes</b>
              </div>
            </div>
            <button
              className="btn btn-primary btn-block"
              style={{ minHeight: 54 }}
              type="submit"
              disabled={pending || pin.length !== 6}
            >
              {pending ? "Submitting…" : `Withdraw ${fiat}`}
            </button>
          </form>
        )}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </div>
    </AppShell>
  );
}
