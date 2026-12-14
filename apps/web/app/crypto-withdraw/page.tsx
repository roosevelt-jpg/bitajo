"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE } from "@bitajo/shared";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function CryptoWithdrawPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [assetCode, setAssetCode] = useState<"BTC" | "ETH" | "USDT" | "USDC">("USDT");
  const [address, setAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    const scale = ASSET_SCALE[assetCode];
    const amountMinor = BigInt(Math.round(Number(amount) * 10 ** scale)).toString();
    try {
      const res = await api.cryptoWithdraw({
        userId,
        assetCode,
        amountMinor,
        destinationAddress: address,
        pin,
        idempotencyKey: `web-cwd-${Date.now()}`,
      });
      setReceipt(
        `${res.withdrawal.id} · ${formatMinor(res.withdrawal.amountMinor, assetCode)} ${assetCode} · ${res.withdrawal.status}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Withdraw failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppShell country={country}>
      <section className="rise stack">
        <PageHeader
          title="Crypto withdraw"
          subtitle="Send BTC/ETH/USDT/USDC to an external address via custodian."
          country={country}
        />
        {receipt ? (
          <div className="panel stack">
            <SuccessMark label="Withdrawal submitted" />
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              {receipt}
            </p>
          </div>
        ) : (
          <form className="panel stack" onSubmit={(e) => void onSubmit(e)}>
            <div className="field">
              <label htmlFor="asset">Asset</label>
              <select
                id="asset"
                value={assetCode}
                onChange={(e) =>
                  setAssetCode(e.target.value as "BTC" | "ETH" | "USDT" | "USDC")
                }
              >
                <option value="USDT">USDT</option>
                <option value="USDC">USDC</option>
                <option value="BTC">BTC</option>
                <option value="ETH">ETH</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="addr">Destination address</label>
              <input
                id="addr"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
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
              {pending ? "Submitting…" : "Withdraw crypto"}
            </button>
          </form>
        )}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </AppShell>
  );
}
