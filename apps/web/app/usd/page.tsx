"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function UsdPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [account, setAccount] = useState<{
    accountNumber: string;
    routingNumber: string;
    bankName: string;
    accountName: string;
    swiftCode: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  async function issue() {
    const userId = loadUserId();
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      setAccount(await api.ensureUsdAccount(userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to issue USD account");
    } finally {
      setLoading(false);
    }
  }

  async function simulate() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    setReceipt(null);
    try {
      const res = await api.simulateUsdInbound({
        userId,
        amountMinor: "10000",
        providerRef: `usd-sim-${Date.now()}`,
      });
      setReceipt(
        `USD inbound ${res.deposit.id} · ${formatMinor(res.deposit.amountMinor, "USD")} USD · ${res.deposit.status}`,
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
          title="USD account"
          subtitle="Receive USD (ACH/wire mock) — eligible for NG and GH users."
          country={country}
        />

        <div className="panel stack">
          <strong>Receive details</strong>
          {loading ? <LoadingBlock label="Issuing USD account…" /> : null}
          {account && !loading ? (
            <>
              <div className="muted">{account.bankName}</div>
              <div className="row">
                <span className="muted">Account</span>
                <code style={{ color: "var(--sand)" }}>{account.accountNumber}</code>
              </div>
              <div className="row">
                <span className="muted">Routing</span>
                <code style={{ color: "var(--sand)" }}>{account.routingNumber}</code>
              </div>
              {account.swiftCode ? (
                <div className="row">
                  <span className="muted">SWIFT</span>
                  <code style={{ color: "var(--sand)" }}>{account.swiftCode}</code>
                </div>
              ) : null}
              <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
                {account.accountName}
              </p>
            </>
          ) : null}
          {!account && !loading ? (
            <button type="button" className="btn" onClick={() => void issue()}>
              Get USD account
            </button>
          ) : null}
        </div>

        {account ? (
          <div className="panel stack">
            <strong>Simulate inbound</strong>
            <p className="muted" style={{ margin: 0 }}>
              Mock $100.00 ACH credit into your Bitajo USD ledger.
            </p>
            <button type="button" className="btn btn-ghost" onClick={() => void simulate()}>
              Simulate $100 credit
            </button>
          </div>
        ) : null}

        {receipt ? <SuccessMark label={receipt} /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
