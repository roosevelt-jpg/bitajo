"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";

export default function UsdPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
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
    setCountry(loadCountry() ?? "GH");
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
    <AppShell country={country} title="USD account">
      <div className="pagettl">
        <div>
          <h1>USD account</h1>
          <p>Receive payments from the US and 30+ platforms.</p>
        </div>
        <Link href="/convert" className="btn btn-primary">
          Convert to local
        </Link>
      </div>

      <div className="panel2">
        <div className="card brand" style={{ padding: 28 }}>
          {loading ? <LoadingBlock label="Issuing USD account…" /> : null}
          {account && !loading ? (
            <>
              <div className="row between">
                <div className="kpi">
                  <span className="l" style={{ color: "#c9cdff" }}>
                    Account ready
                  </span>
                  <span className="v" style={{ color: "#fff" }}>
                    USD
                  </span>
                </div>
                <span className="pill lime">Active</span>
              </div>
              <div className="divider" style={{ background: "rgb(255 255 255/.18)" }} />
              <div className="kv">
                <div>
                  <span style={{ color: "#c9cdff" }}>Account holder</span>
                  <b>{account.accountName}</b>
                </div>
                <div>
                  <span style={{ color: "#c9cdff" }}>Account number</span>
                  <b className="num">{account.accountNumber}</b>
                </div>
                <div>
                  <span style={{ color: "#c9cdff" }}>Routing</span>
                  <b className="num">{account.routingNumber}</b>
                </div>
                {account.swiftCode ? (
                  <div>
                    <span style={{ color: "#c9cdff" }}>SWIFT</span>
                    <b className="num">{account.swiftCode}</b>
                  </div>
                ) : null}
                <div>
                  <span style={{ color: "#c9cdff" }}>Bank</span>
                  <b>{account.bankName}</b>
                </div>
              </div>
              <button
                className="btn btn-lime btn-sm"
                style={{ marginTop: 14 }}
                type="button"
                onClick={() => void navigator.clipboard?.writeText(account.accountNumber)}
              >
                <Icon name="copy" /> Copy account number
              </button>
            </>
          ) : !loading ? (
            <button type="button" className="btn btn-lime" onClick={() => void issue()}>
              Get USD account
            </button>
          ) : null}
        </div>

        <div className="stackv">
          <div className="card">
            <h3>Works with</h3>
            <p className="muted small" style={{ marginTop: 6 }}>
              Upwork, Fiverr, Deel, Payoneer, Wise, PayPal (via bank), Amazon KDP, YouTube AdSense,
              Stripe payouts.
            </p>
          </div>
          <div className="card">
            <h3>Fees and limits</h3>
            <div className="kv" style={{ marginTop: 10 }}>
              <div>
                <span>Deposit fee</span>
                <b>Partner schedule</b>
              </div>
              <div>
                <span>Arrival</span>
                <b>1 to 3 business days</b>
              </div>
            </div>
          </div>
          {account &&
          process.env.NEXT_PUBLIC_PARTNERS_MODE === "mock" &&
          process.env.NODE_ENV !== "production" ? (
            <div className="card soft">
              <h3>Simulate inbound</h3>
              <p className="muted" style={{ marginTop: 6 }}>
                Dev mock $100.00 ACH credit. Live inbound credits arrive on POST /v1/webhooks/usd.
              </p>
              <button type="button" className="btn btn-ghost" style={{ marginTop: 12 }} onClick={() => void simulate()}>
                Simulate $100 credit
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {receipt ? <SuccessMark label={receipt} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
