"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function SendPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [handle, setHandle] = useState("");
  const [assetCode, setAssetCode] = useState("USDT");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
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
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Send"
          subtitle="Internal Bitajo transfer by email, phone, or user id."
          country={country}
        />
        {receipt ? (
          <div className="panel stack">
            <SuccessMark label="Transfer posted" />
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              {receipt}
            </p>
          </div>
        ) : (
          <form className="panel stack" onSubmit={(e) => void onSubmit(e)}>
            <div className="field">
              <label htmlFor="handle">Recipient</label>
              <input
                id="handle"
                placeholder="email / phone / user id"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                required
              />
            </div>
            <button className="btn btn-ghost" type="button" onClick={() => void onLookup()}>
              Lookup
            </button>
            {preview ? <StatusMessage kind="info">{preview}</StatusMessage> : null}
            <div className="field">
              <label htmlFor="asset">Asset</label>
              <select
                id="asset"
                value={assetCode}
                onChange={(e) => setAssetCode(e.target.value)}
              >
                {assets.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="amount">Amount</label>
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
            <button className="btn btn-block" type="submit" disabled={pending || pin.length !== 6}>
              {pending ? "Sending…" : "Send"}
            </button>
          </form>
        )}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
