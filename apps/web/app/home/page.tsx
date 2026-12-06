"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { EmptyState, LoadingBlock, PageHeader, StatusMessage } from "@/components/ui";

type Balance = {
  assetCode: string;
  availableMinor: string;
  available: number;
  isHomeFiat: boolean;
  isForeignFiat?: boolean;
};

export default function HomePage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [balances, setBalances] = useState<Balance[]>([]);
  const [crossHold, setCrossHold] = useState(false);
  const [foreignFiat, setForeignFiat] = useState("GHS");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const data = await api.getBalances(userId);
      setCountry((data.countryCode as "NG" | "GH") || loadCountry() || "NG");
      setBalances(data.balances);
      setCrossHold(data.crossHoldEnabled);
      setForeignFiat(data.foreignFiat);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load balances");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    void refresh();
  }, [refresh]);

  async function enableCrossHold() {
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      const data = await api.enableCrossHold(userId);
      setBalances(data.balances);
      setCrossHold(data.crossHoldEnabled);
      setForeignFiat(data.foreignFiat);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cross-hold failed");
    } finally {
      setPending(false);
    }
  }

  const primary =
    balances.find((b) => b.isHomeFiat) ??
    balances[0] ?? {
      assetCode: country === "NG" ? "NGN" : "GHS",
      available: 0,
      availableMinor: "0",
      isHomeFiat: true,
    };

  const secondary = crossHold
    ? balances.find((b) => b.isForeignFiat)
    : undefined;

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader title="Home" subtitle="Your Bitajo balances" country={country} />

        {loading ? <LoadingBlock label="Refreshing balances…" /> : null}

        {!loading ? (
          <>
            <div>
              <p className="muted" style={{ marginBottom: "0.35rem" }}>
                Available balance
              </p>
              <p
                className="balance-hero brand"
                style={{ fontSize: "clamp(2.35rem, 8vw, 3.4rem)", margin: 0, lineHeight: 1.1 }}
                aria-live="polite"
              >
                {primary.available.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 8,
                })}{" "}
                <span style={{ fontSize: "0.42em" }}>{primary.assetCode}</span>
              </p>
              {secondary ? (
                <p className="muted" style={{ marginTop: "0.45rem", marginBottom: 0 }}>
                  Also holding{" "}
                  {secondary.available.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  {secondary.assetCode}
                </p>
              ) : null}
            </div>

            <nav className="quick-actions" aria-label="Quick actions">
              <Link href="/deposit">Add money</Link>
              <Link href="/send">Send</Link>
              <Link href="/withdraw">Withdraw</Link>
              <Link href="/crypto-withdraw">Crypto out</Link>
              <Link href="/convert">Convert</Link>
              <Link href="/bills">Bills</Link>
              <Link href="/cards">Cards</Link>
              <Link href="/savings">Save</Link>
              <Link href="/security">Security</Link>
            </nav>

            {!crossHold ? (
              <div className="panel stack" style={{ gap: "0.65rem" }}>
                <p className="muted" style={{ margin: 0 }}>
                  Opt in to hold both NGN and GHS. Local deposits and bank payouts stay in your
                  home currency.
                </p>
                <button
                  className="btn btn-ghost"
                  type="button"
                  disabled={pending}
                  onClick={() => void enableCrossHold()}
                >
                  {pending ? "Enabling…" : `Enable ${foreignFiat} cross-hold`}
                </button>
              </div>
            ) : null}

            {balances.length === 0 ? (
              <EmptyState title="No wallets yet" detail="Sign up again if this persists." />
            ) : (
              <div className="stack" style={{ gap: "0" }}>
                {balances.map((b) => (
                  <div
                    key={b.assetCode}
                    className="row"
                    style={{
                      padding: "0.9rem 0",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <div>
                      <strong>{b.assetCode}</strong>
                      {b.isHomeFiat ? (
                        <div className="muted" style={{ fontSize: "0.85rem" }}>
                          Home currency
                        </div>
                      ) : null}
                      {b.isForeignFiat ? (
                        <div className="muted" style={{ fontSize: "0.85rem" }}>
                          Cross-hold
                        </div>
                      ) : null}
                    </div>
                    <strong>
                      {b.available.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 8,
                      })}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : null}

        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
