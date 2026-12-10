"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";
import { StatusMessage, SuccessMark } from "@/components/ui";
import { t } from "@/lib/cms/ui-strings";

export default function SendPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [handle, setHandle] = useState("");
  const [assetCode, setAssetCode] = useState("USDT");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [assets, setAssets] = useState<string[]>(["NGN", "USD", "USDT", "USDC", "BTC"]);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
    const userId = loadUserId();
    if (!userId) return;
    void api.getBalances(userId).then((data) => {
      setCountry((data.countryCode as "NG" | "GH") || "NG");
      const codes = data.balances.map((b) => b.assetCode);
      const preferred = data.crossHoldEnabled
        ? ["NGN", "GHS", "USD", "USDT", "USDC", "BTC"]
        : data.countryCode === "NG"
          ? ["NGN", "USD", "USDT", "USDC", "BTC"]
          : ["GHS", "USD", "USDT", "USDC", "BTC"];
      setAssets(preferred.filter((a) => codes.includes(a) || a === "USD"));
    });
  }, [router]);

  async function onLookup() {
    setError(null);
    try {
      const res = await api.transferLookup(handle);
      setPreview(`${res.email} · ${res.phone} · ${res.countryCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    const scale = ASSET_SCALE[assetCode as keyof typeof ASSET_SCALE] ?? 2;
    const amountMinor = BigInt(Math.round(Number(amount) * 10 ** scale)).toString();
    try {
      const res = await api.transferSend({
        userId,
        toHandle: handle,
        assetCode,
        amountMinor,
        pin,
        idempotencyKey: `web-xfer-${Date.now()}`,
      });
      setReceipt(
        `${res.transfer.id} · ${formatMinor(res.transfer.amountMinor, assetCode)} ${assetCode}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppShell country={country} title="Send">
      <div className="flow">
        <h1 style={{ fontSize: 32 }}>{t("app.home.send")} money</h1>
        <p className="muted">Internal BITAJO transfer by email, phone, or user id.</p>

        {receipt ? (
          <div className="stub">
            <div className="top">
              <span className="stamp">✓</span>
              <SuccessMark label="Transfer posted" />
              <p className="muted" style={{ margin: 0 }}>
                {receipt}
              </p>
            </div>
            <div className="perf" />
            <div className="bot">
              <button className="btn btn-primary btn-block" type="button" onClick={() => setReceipt(null)}>
                Send again
              </button>
            </div>
          </div>
        ) : (
          <form className="stackv" onSubmit={(e) => void onSubmit(e)}>
            <label className="f">
              Recipient
              <div className="inputgrp">
                <span className="addon">@</span>
                <input
                  id="handle"
                  placeholder="email / phone / user id"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  required
                />
              </div>
              {preview ? <span className="hint up">{preview}</span> : null}
            </label>
            <button className="btn btn-ghost btn-sm" type="button" onClick={() => void onLookup()}>
              Lookup recipient
            </button>
            <div className="grid2" style={{ gap: 12 }}>
              <label className="f">
                Amount
                <input
                  id="amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </label>
              <label className="f">
                Asset
                <select id="asset" value={assetCode} onChange={(e) => setAssetCode(e.target.value)}>
                  {assets.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="f">
              Note <span className="hint">(optional)</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Rent share" />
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
                <b className="up">Free</b>
              </div>
              <div>
                <span>Arrives</span>
                <b>Instantly</b>
              </div>
            </div>
            <button
              className="btn btn-primary btn-block"
              style={{ minHeight: 54 }}
              type="submit"
              disabled={pending || pin.length !== 6}
            >
              {pending ? "Sending…" : `Send ${assetCode}`}
            </button>
          </form>
        )}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </div>
    </AppShell>
  );
}
