"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { EmptyState, LoadingBlock, StatusMessage } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { t } from "@/lib/cms/ui-strings";

type Balance = {
  assetCode: string;
  availableMinor: string;
  available: number;
  isHomeFiat: boolean;
  isForeignFiat?: boolean;
};

export default function HomePage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [balances, setBalances] = useState<Balance[]>([]);
  const [crossHold, setCrossHold] = useState(false);
  const [foreignFiat, setForeignFiat] = useState("NGN");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hideBal, setHideBal] = useState(false);
  const [rateLine, setRateLine] = useState("Loading");

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const data = await api.getBalances(userId);
      setCountry((data.countryCode as "NG" | "GH") || loadCountry() || "GH");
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
    setCountry(loadCountry() ?? "GH");
    void refresh();
    void api
      .marketRates()
      .then((rates) => {
        const home = (loadCountry() ?? "GH") === "NG" ? "NGN" : "GHS";
        const pair = rates.fx.find((row) => row.pair.toUpperCase().includes(home));
        if (home === "NGN" && rates.usdNgn) {
          setRateLine(`1 USD = ${rates.usdNgn.toLocaleString(undefined, { maximumFractionDigits: 2 })} NGN`);
          return;
        }
        if (pair) {
          setRateLine(`1 USD = ${pair.sell.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${home}`);
          return;
        }
        if (rates.usdtUsd) {
          setRateLine(`1 USDT = $${rates.usdtUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
          return;
        }
        setRateLine("Unavailable");
      })
      .catch(() => setRateLine("Unavailable"));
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

  const secondary = crossHold ? balances.find((b) => b.isForeignFiat) : undefined;
  const fmt = (n: number, max = 8) =>
    hideBal
      ? "••••••"
      : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: max });

  return (
    <AppShell country={country} title="Home">
      <div className="stackv" style={{ gap: 12 }}>
        <div className="banner">
          <Icon name="shield" />
          <span style={{ flex: 1 }}>{t("app.home.kycBanner")}</span>
          <Link href="/kyc" className="btn btn-sm btn-ghost">
            View status
          </Link>
        </div>

        {loading ? <LoadingBlock label="Refreshing balances…" /> : null}

        {!loading ? (
          <div className="panel2">
            <div className="stackv" style={{ gap: 12 }}>
              <div className="balance">
                <div className="row between">
                  <span style={{ opacity: 0.85 }}>{t("app.home.total")}</span>
                  <button
                    type="button"
                    className="iconbtn"
                    style={{
                      background: "rgb(255 255 255/.14)",
                      border: 0,
                      color: "#fff",
                      width: 36,
                      height: 36,
                    }}
                    aria-label={hideBal ? "Show balance" : "Hide balance"}
                    onClick={() => setHideBal((v) => !v)}
                  >
                    <Icon name="eye" />
                  </button>
                </div>
                <div className="amt" style={{ marginTop: 8 }} aria-live="polite">
                  {fmt(primary.available)}{" "}
                  <span style={{ fontSize: "0.42em", fontWeight: 700 }}>{primary.assetCode}</span>
                </div>
                {secondary ? (
                  <div className="row" style={{ marginTop: 6, gap: 10 }}>
                    <span style={{ opacity: 0.85 }}>
                      Also {fmt(secondary.available, 2)} {secondary.assetCode}
                    </span>
                  </div>
                ) : null}
                <div className="row" style={{ marginTop: 12, gap: 8 }}>
                  <Link href="/deposit" className="btn btn-lime">
                    <Icon name="plus" /> {t("app.home.add")}
                  </Link>
                  <Link href="/withdraw" className="btn btn-white">
                    <Icon name="minus" /> {t("app.home.cashout")}
                  </Link>
                  <Link
                    href="/send"
                    className="btn"
                    style={{ color: "#fff", borderColor: "rgb(255 255 255/.35)" }}
                  >
                    <Icon name="send" /> {t("app.home.send")}
                  </Link>
                </div>
              </div>

              <div className="qa" aria-label="Quick actions">
                <Link href="/convert">
                  <span className="ic">
                    <Icon name="plus" />
                  </span>
                  Buy
                </Link>
                <Link href="/withdraw">
                  <span className="ic">
                    <Icon name="minus" />
                  </span>
                  Sell
                </Link>
                <Link href="/convert">
                  <span className="ic">
                    <Icon name="swap" />
                  </span>
                  Swap
                </Link>
                <Link href="/gift-cards">
                  <span className="ic">
                    <Icon name="gift" />
                  </span>
                  Gift cards
                </Link>
                <Link href="/bills">
                  <span className="ic">
                    <Icon name="bolt" />
                  </span>
                  Airtime
                </Link>
                <Link href="/cards">
                  <span className="ic">
                    <Icon name="card" />
                  </span>
                  Card
                </Link>
              </div>

              <div className="card">
                <div className="row between">
                  <h3>{t("app.home.assets")}</h3>
                  <Link href="/deposit" className="small">
                    Manage
                  </Link>
                </div>
                {balances.length === 0 ? (
                  <EmptyState title="No wallets yet" detail="Refresh the page, or contact support if this continues." />
                ) : (
                  <div className="list" style={{ marginTop: 6 }}>
                    {balances.map((b) => (
                      <div key={b.assetCode} className="li">
                        <span className="avatar">{b.assetCode.slice(0, 2)}</span>
                        <div className="grow">
                          <div className="t">{b.assetCode}</div>
                          <div className="s">
                            {b.isHomeFiat
                              ? "Home currency"
                              : b.isForeignFiat
                                ? "Cross-hold"
                                : "Wallet"}
                          </div>
                        </div>
                        <div className="r">
                          <b className="num">{fmt(b.available)}</b>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="stackv" style={{ gap: 12 }}>
              <div className="card soft">
                <h3>{t("app.home.rates")}</h3>
                <div className="kv" style={{ marginTop: 8 }}>
                  <div>
                    <span>Live rates</span>
                    <b className="num">{rateLine}</b>
                  </div>
                  <div>
                    <span>Home market</span>
                    <b>{country}</b>
                  </div>
                </div>
                <Link href="/convert" className="btn btn-primary" style={{ marginTop: 10 }}>
                  Trade at live rate
                </Link>
              </div>

              {!crossHold ? (
                <div className="card">
                  <h3>Hold NGN and GHS</h3>
                  <p className="muted" style={{ marginTop: 6 }}>
                    Opt in to hold both currencies. Local deposits stay in your home currency.
                  </p>
                  <button
                    className="btn btn-ghost"
                    type="button"
                    style={{ marginTop: 14 }}
                    disabled={pending}
                    onClick={() => void enableCrossHold()}
                  >
                    {pending ? "Enabling…" : `Enable ${foreignFiat} cross-hold`}
                  </button>
                </div>
              ) : null}

              <div className="card" style={{ background: "var(--lime)", border: 0, color: "#0b0d17" }}>
                <h3>{t("app.home.invite")}</h3>
                <p style={{ marginTop: 6 }}>{t("app.home.inviteBody")}</p>
                <Link href="/referrals" className="btn btn-primary" style={{ marginTop: 14 }}>
                  <Icon name="copy" /> Copy invite link
                </Link>
              </div>
            </div>
          </div>
        ) : null}

        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </div>
    </AppShell>
  );
}
