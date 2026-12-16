"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";
import { currencySymbol } from "@/lib/currency-display";

export default function SalaryPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [homeFiat, setHomeFiat] = useState("GHS");
  const [va, setVa] = useState<{
    accountNumber?: string;
    bankName?: string;
    accountName?: string;
  } | null>(null);
  const [usd, setUsd] = useState<{
    accountNumber?: string;
    routingNumber?: string;
    bankName?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    void (async () => {
      setLoading(true);
      try {
        const balances = await api.getBalances(userId);
        setCountry((balances.countryCode as "NG" | "GH") || "GH");
        setHomeFiat(balances.homeFiat);
        const [local, dollar] = await Promise.all([
          api.ensureVirtualAccount(userId).catch(() => null),
          api.ensureUsdAccount(userId).catch(() => null),
        ]);
        if (local) {
          setVa({
            accountNumber: (local as { accountNumber?: string }).accountNumber,
            bankName: (local as { bankName?: string }).bankName,
            accountName: (local as { accountName?: string }).accountName,
          });
        }
        if (dollar) {
          setUsd({
            accountNumber: dollar.accountNumber,
            routingNumber: dollar.routingNumber,
            bankName: dollar.bankName,
          });
        }
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load inbound details");
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  return (
    <AppShell country={country} title="Salary">
      <div className="pagettl">
        <div>
          <h1>Get paid into Sawa</h1>
          <p>
            Share these details with payroll or clients. Local {currencySymbol(homeFiat)} and USD
            inbound land in your wallets instantly when credited.
          </p>
        </div>
      </div>

      {loading ? <LoadingBlock label="Loading receive details…" /> : null}

      <div className="panel2">
        <div className="card stackv">
          <h3>Local salary ({homeFiat})</h3>
          <p className="muted" style={{ margin: 0 }}>
            Use your Sawa virtual account for employer or freelancing payouts in {homeFiat}.
          </p>
          {va?.accountNumber ? (
            <div className="stackv" style={{ gap: 6 }}>
              <div className="row between">
                <span className="muted">Bank</span>
                <strong>{va.bankName || "Partner bank"}</strong>
              </div>
              <div className="row between">
                <span className="muted">Account name</span>
                <strong>{va.accountName || "Sawa"}</strong>
              </div>
              <div className="row between">
                <span className="muted">Account number</span>
                <strong className="up">{va.accountNumber}</strong>
              </div>
            </div>
          ) : (
            <p className="muted">Open Wallets to provision your local virtual account.</p>
          )}
          <Link href="/deposit" className="btn btn-ghost">
            Open wallets
          </Link>
        </div>

        <div className="card stackv">
          <h3>USD / international</h3>
          <p className="muted" style={{ margin: 0 }}>
            For remote payroll and cross-border invoices. Pair with WorldWallet when you need local
            cash.
          </p>
          {usd?.accountNumber ? (
            <div className="stackv" style={{ gap: 6 }}>
              <div className="row between">
                <span className="muted">Bank</span>
                <strong>{usd.bankName || "USD partner"}</strong>
              </div>
              <div className="row between">
                <span className="muted">Account</span>
                <strong className="up">{usd.accountNumber}</strong>
              </div>
              {usd.routingNumber ? (
                <div className="row between">
                  <span className="muted">Routing</span>
                  <strong className="up">{usd.routingNumber}</strong>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="muted">Activate a USD receive account for ACH / wire-style inbounds.</p>
          )}
          <div className="row">
            <Link href="/usd" className="btn btn-primary">
              USD account
            </Link>
            <Link href="/convert" className="btn btn-ghost">
              WorldWallet
            </Link>
          </div>
        </div>
      </div>

      <div className="card soft stackv">
        <h3 style={{ margin: 0 }}>After payday</h3>
        <ul className="muted" style={{ margin: 0, paddingLeft: 18 }}>
          <li>Auto-save a cut into a pot</li>
          <li>Pay rent or split bills with @handles</li>
          <li>Convert leftovers on WorldWallet with a locked quote</li>
        </ul>
        <div className="row">
          <Link href="/savings" className="btn btn-ghost btn-sm">
            Pots
          </Link>
          <Link href="/send" className="btn btn-ghost btn-sm">
            People
          </Link>
          <Link href="/subscriptions" className="btn btn-ghost btn-sm">
            Subscriptions
          </Link>
        </div>
      </div>

      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
