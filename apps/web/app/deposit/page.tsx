"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";

export default function DepositPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [va, setVa] = useState<{
    accountNumber: string;
    bankName: string | null;
    accountName: string | null;
  } | null>(null);
  const [cryptoAddr, setCryptoAddr] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fiat = country === "NG" ? "NGN" : "GHS";

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    const userId = loadUserId();
    if (!userId) router.replace("/login");
  }, [router]);

  async function loadVa() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    try {
      const data = await api.ensureVirtualAccount(userId);
      setVa(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "VA failed");
    }
  }

  async function loadCrypto() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    try {
      const data = await api.cryptoAddress({
        userId,
        assetCode: "USDT",
        network: "ethereum",
      });
      setCryptoAddr(data.address);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Address failed");
    }
  }

  async function simulate() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    try {
      await api.simulateDeposit({
        userId,
        amountMinor: country === "NG" ? "1000000" : "10000",
        providerRef: `sim-${Date.now()}`,
      });
      setMessage(`Mock ${fiat} deposit credited — check Home`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulate failed");
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section
        className="rise"
        style={{ maxWidth: 560, display: "grid", gap: "1rem", paddingBottom: "3rem" }}
      >
        <h1 style={{ marginBottom: 0 }}>Deposit</h1>
        <p className="muted">
          Fund your Bitajo {fiat} wallet or receive crypto via omnibus custodian.
        </p>

        <div className="panel" style={{ display: "grid", gap: "0.65rem" }}>
          <strong>{fiat} virtual account</strong>
          {va ? (
            <>
              <div>{va.bankName}</div>
              <code style={{ color: "var(--sand)" }}>{va.accountNumber}</code>
              <div className="muted">{va.accountName}</div>
            </>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              Issue a partner VA for local deposits.
            </p>
          )}
          <button className="btn btn-ghost" type="button" onClick={() => void loadVa()}>
            {va ? "Refresh VA" : "Get virtual account"}
          </button>
          <button className="btn" type="button" onClick={() => void simulate()}>
            Simulate deposit (mock)
          </button>
        </div>

        <div className="panel" style={{ display: "grid", gap: "0.65rem" }}>
          <strong>Crypto address (USDT)</strong>
          {cryptoAddr ? (
            <code style={{ color: "var(--sand)", wordBreak: "break-all" }}>{cryptoAddr}</code>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              BTC / USDT / USDC from the custodian mock.
            </p>
          )}
          <button className="btn btn-ghost" type="button" onClick={() => void loadCrypto()}>
            Generate address
          </button>
        </div>

        {message ? <p style={{ color: "var(--mint)" }}>{message}</p> : null}
        {error ? <p style={{ color: "var(--danger)" }}>{error}</p> : null}
      </section>
    </main>
  );
}
