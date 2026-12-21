"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";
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
      setError(err instanceof Error ? err.message : "Could not load your USD account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell country={country} title="USD account">
      <div className="pagettl">
        <div>
          <h1>USD account</h1>
          <p>Receive payments from the US and 30+ platforms.</p>
        </div>
        <Link href="/get-paid" className="btn btn-primary">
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
                <b>Shown before you confirm</b>
              </div>
              <div>
                <span>Arrival</span>
                <b>1 to 3 business days</b>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
