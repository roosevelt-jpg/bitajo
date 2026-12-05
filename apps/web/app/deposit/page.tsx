"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function DepositPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [va, setVa] = useState<{
    accountNumber: string;
    bankName: string | null;
    accountName: string | null;
  } | null>(null);
  const [asset, setAsset] = useState<"BTC" | "USDT" | "USDC">("USDT");
  const [cryptoAddr, setCryptoAddr] = useState<string | null>(null);
  const [loadingVa, setLoadingVa] = useState(false);
  const [loadingCrypto, setLoadingCrypto] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fiat = country === "NG" ? "NGN" : "GHS";

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  async function loadVa() {
    const userId = loadUserId();
    if (!userId) return;
    setLoadingVa(true);
    setError(null);
    try {
      setVa(await api.ensureVirtualAccount(userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "VA failed");
    } finally {
      setLoadingVa(false);
    }
  }

  async function loadCrypto() {
    const userId = loadUserId();
    if (!userId) return;
    setLoadingCrypto(true);
    setError(null);
    try {
      const data = await api.cryptoAddress({
        userId,
        assetCode: asset,
        network: asset === "BTC" ? "bitcoin" : "ethereum",
      });
      setCryptoAddr(data.address);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Address failed");
    } finally {
      setLoadingCrypto(false);
    }
  }

  async function simulate() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    setReceipt(null);
    try {
      const amountMinor = country === "NG" ? "1000000" : "10000";
      const res = await api.simulateDeposit({
        userId,
        amountMinor,
        providerRef: `sim-${Date.now()}`,
      });
      setReceipt(
        `Deposit ${res.deposit.id} · ${formatMinor(String(res.deposit.amountMinor), fiat)} ${fiat} · ${res.deposit.status}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulate failed");
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Deposit"
          subtitle={`Fund Bitajo with ${fiat} or crypto via the omnibus custodian.`}
          country={country}
        />

        <div className="panel stack">
          <strong>{fiat} virtual account</strong>
          {loadingVa ? <LoadingBlock label="Issuing VA…" /> : null}
          {va && !loadingVa ? (
            <>
              <div className="muted">{va.bankName}</div>
              <code style={{ color: "var(--sand)", fontSize: "1.05rem" }}>{va.accountNumber}</code>
              <div className="muted">{va.accountName}</div>
            </>
          ) : null}
          {!va && !loadingVa ? (
            <p className="muted" style={{ margin: 0 }}>
              Issue a partner virtual account for local bank transfers.
            </p>
          ) : null}
          <button className="btn btn-ghost" type="button" onClick={() => void loadVa()} disabled={loadingVa}>
            {va ? "Refresh VA" : "Get virtual account"}
          </button>
          <button className="btn" type="button" onClick={() => void simulate()}>
            Simulate deposit (mock)
          </button>
        </div>

        <div className="panel stack">
          <strong>Crypto address</strong>
          <div className="field">
            <label htmlFor="asset">Asset</label>
            <select
              id="asset"
              value={asset}
              onChange={(e) => {
                setAsset(e.target.value as "BTC" | "USDT" | "USDC");
                setCryptoAddr(null);
              }}
            >
              <option value="USDT">USDT</option>
              <option value="USDC">USDC</option>
              <option value="BTC">BTC</option>
            </select>
          </div>
          {loadingCrypto ? <LoadingBlock label="Requesting address…" /> : null}
          {cryptoAddr && !loadingCrypto ? (
            <code style={{ color: "var(--sand)", wordBreak: "break-all" }}>{cryptoAddr}</code>
          ) : null}
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => void loadCrypto()}
            disabled={loadingCrypto}
          >
            Generate {asset} address
          </button>
        </div>

        {receipt ? (
          <div className="panel">
            <SuccessMark label="Deposit credited" />
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              {receipt}
            </p>
          </div>
        ) : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
