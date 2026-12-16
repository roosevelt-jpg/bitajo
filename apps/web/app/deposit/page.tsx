"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { currencySymbol } from "@/lib/currency-display";
import { t } from "@/lib/cms/ui-strings";

type Tab = "crypto" | "fiat" | "usd";

export default function DepositPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [tab, setTab] = useState<Tab>("crypto");
  const [va, setVa] = useState<{
    accountNumber: string;
    bankName: string | null;
    accountName: string | null;
  } | null>(null);
  const [asset, setAsset] = useState<"BTC" | "ETH" | "USDT" | "USDC">("USDT");
  const [cryptoAddr, setCryptoAddr] = useState<string | null>(null);
  const [loadingVa, setLoadingVa] = useState(false);
  const [loadingCrypto, setLoadingCrypto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fiat = country === "NG" ? "NGN" : "GHS";

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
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

  return (
    <AppShell country={country} title="Add money">
      <div className="flow">
        <h1 style={{ fontSize: 32 }}>{t("app.home.add")}</h1>
        <p className="muted">
          Fund with crypto, a local {currencySymbol(fiat)} bank transfer, or USD. Match the network for crypto, and only send from an account in your name for bank transfers.
        </p>
        <div className="tabs">
          <button type="button" className={tab === "crypto" ? "on" : undefined} onClick={() => setTab("crypto")}>
            Crypto
          </button>
          <button type="button" className={tab === "fiat" ? "on" : undefined} onClick={() => setTab("fiat")}>
            {currencySymbol(fiat)} transfer
          </button>
          <button type="button" className={tab === "usd" ? "on" : undefined} onClick={() => setTab("usd")}>
            $ USD
          </button>
        </div>

        {tab === "crypto" ? (
          <div className="stackv">
            <div className="grid2" style={{ gap: 12 }}>
              <label className="f">
                Asset
                <select
                  value={asset}
                  onChange={(e) => {
                    setAsset(e.target.value as "BTC" | "ETH" | "USDT" | "USDC");
                    setCryptoAddr(null);
                  }}
                >
                  <option value="USDT">₮ USDT</option>
                  <option value="USDC">USDC</option>
                  <option value="BTC">BTC</option>
                  <option value="ETH">ETH</option>
                </select>
              </label>
              <label className="f">
                Network
                <select disabled>
                  <option>{asset === "BTC" ? "Bitcoin" : "Ethereum"}</option>
                </select>
              </label>
            </div>
            <div className="card" style={{ display: "grid", justifyItems: "center", gap: 14, textAlign: "center" }}>
              {loadingCrypto ? <LoadingBlock label="Requesting address…" /> : null}
              {cryptoAddr && !loadingCrypto ? (
                <>
                  <div className="small muted">Your {asset} address</div>
                  <code style={{ fontWeight: 600, fontSize: 15, overflowWrap: "anywhere" }}>{cryptoAddr}</code>
                  <button
                    className="btn btn-primary"
                    type="button"
                    onClick={() => void navigator.clipboard?.writeText(cryptoAddr)}
                  >
                    <Icon name="copy" /> Copy address
                  </button>
                </>
              ) : (
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={() => void loadCrypto()}
                  disabled={loadingCrypto}
                >
                  Generate {asset} address
                </button>
              )}
            </div>
            <div className="banner small">
              <Icon name="shield" />
              Send only {asset} on the selected network. Credited after confirmations.
            </div>
          </div>
        ) : null}

        {tab === "fiat" ? (
          <div className="stackv">
            {loadingVa ? <LoadingBlock label="Getting account number…" /> : null}
            {va && !loadingVa ? (
              <div className="card brand">
                <div className="small" style={{ opacity: 0.8 }}>
                  Transfer to this account from any {country === "NG" ? "Nigerian" : "Ghanaian"} bank
                </div>
                <div style={{ font: "800 32px/1.2 var(--display)", marginTop: 10 }} className="num">
                  {va.accountNumber}
                </div>
                <div style={{ marginTop: 4 }}>
                  {va.bankName} · {va.accountName}
                </div>
                <button
                  className="btn btn-lime btn-sm"
                  style={{ marginTop: 14 }}
                  type="button"
                  onClick={() => void navigator.clipboard?.writeText(va.accountNumber)}
                >
                  <Icon name="copy" /> Copy number
                </button>
              </div>
            ) : (
              <button className="btn btn-primary" type="button" onClick={() => void loadVa()} disabled={loadingVa}>
                Get virtual account
              </button>
            )}
          </div>
        ) : null}

        {tab === "usd" ? (
          <div className="stackv">
            <p className="muted">Use your USD account details to receive ACH or wire payments.</p>
            <Link href="/usd" className="btn btn-primary">
              Show USD account details
            </Link>
          </div>
        ) : null}

        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </div>
    </AppShell>
  );
}
