"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { ApiError, api, loadUserId } from "@/lib/api";
import { EmptyState, LoadingBlock, StatusMessage } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { CurrencyCardsRail, type CurrencyCardStat } from "@/components/CurrencyCardsRail";
import { AssetMark } from "@/components/ui/AssetMark";
import { assetTitle, currencySymbol } from "@/lib/currency-display";
import { t } from "@/lib/cms/ui-strings";
import { isAppScreenPreview, markAppScreenEmbed } from "@/lib/app-screen-preview";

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
  const [flows, setFlows] = useState<Record<string, { inMinor: number; outMinor: number }>>({});
  const [crossHold, setCrossHold] = useState(false);
  const [foreignFiat, setForeignFiat] = useState("NGN");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hideBal, setHideBal] = useState(false);
  const [rateLine, setRateLine] = useState("Loading");
  const [isStaff, setIsStaff] = useState(false);

  const refresh = useCallback(async () => {
    if (isAppScreenPreview()) {
      markAppScreenEmbed();
      setCountry("GH");
      setIsStaff(true);
      setBalances([
        { assetCode: "GHS", availableMinor: "321000", available: 3210, isHomeFiat: true },
        { assetCode: "USD", availableMinor: "39156", available: 391.56, isHomeFiat: false },
        { assetCode: "USDT", availableMinor: "2140000000", available: 2140, isHomeFiat: false },
        { assetCode: "BTC", availableMinor: "1820000", available: 0.0182, isHomeFiat: false },
      ]);
      setFlows({
        GHS: { inMinor: 82000, outMinor: 14000 },
        USD: { inMinor: 12000, outMinor: 4000 },
        USDT: { inMinor: 50000, outMinor: 12000 },
        BTC: { inMinor: 200000, outMinor: 0 },
      });
      setRateLine("1 USD = 15.32 GHS");
      setLoading(false);
      setError(null);
      return;
    }
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const [data, hist, profile] = await Promise.all([
        api.getBalances(userId),
        api.history(userId).catch(() => ({ items: [] as Array<{
          type: string;
          assetCode: string;
          amountMinor: string;
          direction?: "in" | "out";
        }> })),
        api.profile(userId).catch(() => null),
      ]);
      setIsStaff(Boolean(profile?.staffRole) || profile?.kycTier === "L2");
      setCountry((data.countryCode as "NG" | "GH") || loadCountry() || "GH");
      setBalances(data.balances);
      setCrossHold(data.crossHoldEnabled);
      setForeignFiat(data.foreignFiat);
      const next: Record<string, { inMinor: number; outMinor: number }> = {};
      for (const item of hist.items) {
        const code = item.assetCode;
        if (!next[code]) next[code] = { inMinor: 0, outMinor: 0 };
        const amount = Number(item.amountMinor) || 0;
        const direction =
          item.direction ??
          (item.type === "deposit" || item.type === "convert"
            ? "in"
            : item.type === "payout" || item.type === "crypto_withdraw"
              ? "out"
              : null);
        if (direction === "in") next[code].inMinor += amount;
        if (direction === "out") next[code].outMinor += amount;
      }
      setFlows(next);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }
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

  const cards: CurrencyCardStat[] = useMemo(
    () =>
      balances.map((b) => ({
        assetCode: b.assetCode,
        available: b.available,
        isHomeFiat: b.isHomeFiat,
        isForeignFiat: b.isForeignFiat,
        inMinor: flows[b.assetCode]?.inMinor ?? 0,
        outMinor: flows[b.assetCode]?.outMinor ?? 0,
      })),
    [balances, flows],
  );

  const fmt = (n: number, max = 8) =>
    hideBal
      ? "••••••"
      : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: max });

  return (
    <AppShell country={country} title="Home">
      <div className="stackv" style={{ gap: 12 }}>
        {!isStaff ? (
          <div className="banner">
            <Icon name="shield" />
            <span style={{ flex: 1 }}>{t("app.home.kycBanner")}</span>
            <Link href="/kyc" className="btn btn-sm btn-ghost">
              View status
            </Link>
          </div>
        ) : null}

        {loading ? <LoadingBlock label="Refreshing balances…" /> : null}

        {!loading ? (
          <div className="stackv" style={{ gap: 14 }}>
            <div className="stackv" style={{ gap: 8 }}>
              <div className="row between">
                <h2 style={{ margin: 0, fontSize: 18 }}>Your currencies</h2>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setHideBal((v) => !v)}>
                  {hideBal ? "Show balances" : "Hide balances"}
                </button>
              </div>
              {cards.length === 0 ? (
                <EmptyState title="No wallets yet" detail="Refresh the page, or contact support if this continues." />
              ) : (
                <CurrencyCardsRail wallets={cards} hidden={hideBal} format={fmt} />
              )}
              <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                <Link href="/deposit" className="btn btn-lime">
                  <Icon name="plus" /> {t("app.home.add")}
                </Link>
                <Link href="/withdraw" className="btn btn-white">
                  <Icon name="minus" /> {t("app.home.cashout")}
                </Link>
                <Link href="/send" className="btn btn-ghost">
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
              <Link href="/p2p">
                <span className="ic">
                  <Icon name="swap" />
                </span>
                P2P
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

            <div className="panel2 home-below">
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
                        <AssetMark code={b.assetCode} />
                        <div className="grow">
                          <div className="t">
                            {assetTitle(b.assetCode)}{" "}
                            <span className="muted" style={{ fontWeight: 600 }}>
                              {currencySymbol(b.assetCode)}
                            </span>
                          </div>
                          <div className="s">
                            {b.isHomeFiat
                              ? "Home currency"
                              : b.isForeignFiat
                                ? "Cross-hold"
                                : "Wallet"}
                          </div>
                        </div>
                        <div className="r">
                          <b className="num">
                            {hideBal ? "••••" : `${currencySymbol(b.assetCode)}${fmt(b.available)}`}
                          </b>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
                  <Link href="/p2p" className="btn btn-ghost" style={{ marginTop: 8 }}>
                    Trade P2P with escrow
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
          </div>
        ) : null}

        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </div>
    </AppShell>
  );
}
