"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE, type AssetCode } from "@bitajo/shared";
import { StatusMessage, SuccessMark } from "@/components/ui";
import { CurrencyPairMark } from "@/components/ui/AssetMark";
import { currencySymbol } from "@/lib/currency-display";

type Mode = "crypto" | "fiat" | "usd";

export default function ConvertPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [mode, setMode] = useState<Mode>("crypto");
  const [amount, setAmount] = useState("10");
  const [fiatDirection, setFiatDirection] = useState<"home_to_foreign" | "foreign_to_home">(
    "home_to_foreign",
  );
  const [crossHold, setCrossHold] = useState(false);
  const [homeFiat, setHomeFiat] = useState<"NGN" | "GHS">("GHS");
  const [foreignFiat, setForeignFiat] = useState<"NGN" | "GHS">("NGN");
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [toAmount, setToAmount] = useState<string | null>(null);
  const [fromAmount, setFromAmount] = useState<string | null>(null);
  const [feeMinor, setFeeMinor] = useState<string | null>(null);
  const [feeBps, setFeeBps] = useState(0);
  const [cryptoAsset, setCryptoAsset] = useState<"BTC" | "ETH" | "USDT" | "USDC">("USDT");
  const [fromAsset, setFromAsset] = useState<string>("USDT");
  const [toAsset, setToAsset] = useState<string>("GHS");
  const [seconds, setSeconds] = useState(20);
  const [pin, setPin] = useState("");
  const [requiresPin, setRequiresPin] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const pair = useMemo(() => {
    if (mode === "usd") return `USD/${homeFiat}`;
    if (mode === "crypto") return `${cryptoAsset}/${homeFiat}`;
    if (fiatDirection === "home_to_foreign") return `${homeFiat}/${foreignFiat}`;
    return `${foreignFiat}/${homeFiat}`;
  }, [mode, homeFiat, foreignFiat, fiatDirection, cryptoAsset]);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    if (!loadUserId()) router.replace("/login");
    void refreshWallets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    if (!quoteId || seconds <= 0) return;
    const id = window.setInterval(() => setSeconds((s) => (s <= 0 ? 0 : s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [quoteId, seconds]);

  async function refreshWallets() {
    const userId = loadUserId();
    if (!userId) return;
    try {
      const data = await api.getBalances(userId);
      setCountry((data.countryCode as "NG" | "GH") || "GH");
      setHomeFiat(data.homeFiat as "NGN" | "GHS");
      setForeignFiat(data.foreignFiat as "NGN" | "GHS");
      setCrossHold(data.crossHoldEnabled);
    } catch {
      /* home page will surface wallet errors */
    }
  }

  async function enableCrossHold() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    setPending(true);
    try {
      const data = await api.enableCrossHold(userId);
      setCrossHold(data.crossHoldEnabled);
      setHomeFiat(data.homeFiat as "NGN" | "GHS");
      setForeignFiat(data.foreignFiat as "NGN" | "GHS");
      setMode("fiat");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that currency");
    } finally {
      setPending(false);
    }
  }

  async function lockQuote() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    setReceipt(null);
    setPending(true);
    const sellAsset =
      mode === "usd"
        ? "USD"
        : mode === "crypto"
          ? cryptoAsset
          : fiatDirection === "home_to_foreign"
            ? homeFiat
            : foreignFiat;
    const scale = ASSET_SCALE[sellAsset as AssetCode];
    const fromAmountMinor = BigInt(Math.round(Number(amount) * 10 ** scale)).toString();
    try {
      const q = await api.quote({
        userId,
        pair,
        side: "sell",
        fromAmountMinor,
      });
      setQuoteId(q.id);
      setToAmount(q.toAmountMinor);
      setFromAmount(q.fromAmountMinor);
      setFeeMinor(q.feeMinor ?? "0");
      setFeeBps(q.feeBps ?? (q.fromAsset === q.toAsset ? 0 : 50));
      setFromAsset(q.fromAsset);
      setToAsset(q.toAsset);
      setSeconds(q.ttlSeconds);
      setRequiresPin(Boolean(q.requiresPin));
      setPin("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Quote failed");
    } finally {
      setPending(false);
    }
  }

  async function accept() {
    const userId = loadUserId();
    if (!userId || !quoteId) return;
    setError(null);
    setPending(true);
    try {
      const res = await api.acceptQuote({
        userId,
        quoteId,
        pin: requiresPin ? pin : undefined,
      });
      setReceipt(
        `${res.pair} settled · ${formatMinor(res.fromAmountMinor, res.fromAsset as AssetCode)} ${res.fromAsset} → ${formatMinor(
          res.toAmountMinor,
          res.toAsset as AssetCode,
        )} ${res.toAsset}`,
      );
      setQuoteId(null);
      setRequiresPin(false);
      setPin("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Accept failed");
    } finally {
      setPending(false);
    }
  }

  const sellLabel =
    mode === "usd"
      ? "USD"
      : mode === "crypto"
        ? cryptoAsset
        : fiatDirection === "home_to_foreign"
          ? homeFiat
          : foreignFiat;
  const receiveHint =
    mode === "crypto" || mode === "usd"
      ? homeFiat
      : fiatDirection === "home_to_foreign"
        ? foreignFiat
        : homeFiat;

  return (
    <AppShell country={country} title="WorldWallet">
      <div className="flow">
        <div className="pagettl" style={{ padding: 0 }}>
          <div>
            <h1 style={{ fontSize: 32 }}>WorldWallet</h1>
            <p>
              Cross-border FX with a locked quote — no surprise mid-market drift after you confirm.
              Convert dollars or crypto to {currencySymbol(homeFiat)}, or move between {currencySymbol(homeFiat)} and{" "}
              {currencySymbol(foreignFiat)} once that wallet is on.
            </p>
          </div>
        </div>
        <div className="card soft">
          <CurrencyPairMark from={sellLabel} to={receiveHint} />
          <p className="small muted" style={{ margin: "8px 0 0" }}>
            Pair {pair} · quote holds ~20s · fee shown before PIN · receipt in Transactions
          </p>
          <ul className="small muted" style={{ margin: "8px 0 0", paddingLeft: 18 }}>
            <li>Same-currency moves are free · cross-currency convert fee 0.50%</li>
            <li>Rate locked when you tap Lock quote</li>
            <li>Same-wallet settle — no bank delay on crypto pairs</li>
          </ul>
        </div>
        <div className="seg" style={{ justifySelf: "start" }}>
          <button
            type="button"
            className={mode === "crypto" ? "on" : undefined}
            onClick={() => {
              setMode("crypto");
              setQuoteId(null);
              setReceipt(null);
            }}
          >
            Crypto → {currencySymbol(homeFiat)}
          </button>
          <button
            type="button"
            className={mode === "usd" ? "on" : undefined}
            onClick={() => {
              setMode("usd");
              setQuoteId(null);
              setReceipt(null);
            }}
          >
            USD → {currencySymbol(homeFiat)}
          </button>
          <button
            type="button"
            className={mode === "fiat" ? "on" : undefined}
            disabled={!crossHold}
            onClick={() => {
              setMode("fiat");
              setQuoteId(null);
              setReceipt(null);
            }}
          >
            {currencySymbol(homeFiat)}↔{currencySymbol(foreignFiat)}
          </button>
        </div>

        {!crossHold ? (
          <div className="card soft stackv">
            <p className="muted" style={{ margin: 0 }}>
              Hold both ₦ and ₵ on one account. Deposits and local bank payouts stay in your
              home currency ({currencySymbol(homeFiat)}).
            </p>
            <button
              className="btn btn-primary"
              type="button"
              disabled={pending}
              onClick={() => void enableCrossHold()}
            >
              {pending ? "Enabling…" : `Hold ${currencySymbol(foreignFiat)} too`}
            </button>
          </div>
        ) : null}

        {receipt ? (
          <div className="stub">
            <div className="top">
              <span className="stamp">✓</span>
              <SuccessMark label="Convert complete" />
              <p className="muted" style={{ margin: 0 }}>{receipt}</p>
            </div>
            <div className="perf" />
            <div className="bot">
              <button className="btn btn-primary btn-block" type="button" onClick={() => setReceipt(null)}>
                New convert
              </button>
            </div>
          </div>
        ) : (
          <div className="stackv">
            <div className="row between">
              <strong>
                <CurrencyPairMark from={sellLabel} to={receiveHint} />
              </strong>
              <span
                className="pill brand"
                aria-live="polite"
                aria-label={quoteId ? `Quote expires in ${seconds} seconds` : "No active quote"}
              >
                {quoteId ? `${seconds}s` : "—"}
              </span>
            </div>

            {mode === "usd" ? (
              <p className="muted" style={{ margin: 0 }}>
                Sell dollars from client payments and receive {homeFiat}. Then cash out to your local bank.
              </p>
            ) : mode === "fiat" ? (
              <label className="f">
                Direction
                <select
                  id="dir"
                  value={fiatDirection}
                  onChange={(e) => {
                    setFiatDirection(e.target.value as "home_to_foreign" | "foreign_to_home");
                    setQuoteId(null);
                  }}
                >
                  <option value="home_to_foreign">
                    Sell {homeFiat} → {foreignFiat}
                  </option>
                  <option value="foreign_to_home">
                    Sell {foreignFiat} → {homeFiat}
                  </option>
                </select>
              </label>
            ) : (
              <label className="f">
                Asset
                <select
                  id="crypto"
                  value={cryptoAsset}
                  onChange={(e) => {
                    setCryptoAsset(e.target.value as "BTC" | "ETH" | "USDT" | "USDC");
                    setQuoteId(null);
                  }}
                >
                  <option value="USDT">USDT</option>
                  <option value="USDC">USDC</option>
                  <option value="BTC">BTC</option>
                  <option value="ETH">ETH</option>
                </select>
              </label>
            )}

            <div className="amountbox">
              <div className="small muted">You sell ({sellLabel})</div>
              <input
                id="from"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            {toAmount && fromAmount ? (
              <div className="card soft kv">
                <div>
                  <span>You receive</span>
                  <b className="num">
                    {formatMinor(toAmount, toAsset as AssetCode)} {toAsset}
                  </b>
                </div>
                <div>
                  <span>You sell</span>
                  <b className="num">
                    {formatMinor(fromAmount, fromAsset as AssetCode)} {fromAsset}
                  </b>
                </div>
                <div>
                  <span>Convert fee</span>
                  <b className="num">
                    {feeBps === 0 || !feeMinor || feeMinor === "0"
                      ? "Free"
                      : `${formatMinor(feeMinor, toAsset as AssetCode)} ${toAsset} (${(feeBps / 100).toFixed(2)}%)`}
                  </b>
                </div>
              </div>
            ) : null}
            {requiresPin ? (
              <label className="f">
                Transaction PIN
                <input
                  id="pin"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  autoComplete="one-time-code"
                />
              </label>
            ) : null}
            {quoteId && seconds <= 0 ? (
              <StatusMessage kind="error">Quote expired — lock a new one.</StatusMessage>
            ) : null}
            <div className="row">
              <button
                className="btn btn-primary"
                type="button"
                disabled={pending || (mode === "fiat" && !crossHold)}
                onClick={() => void lockQuote()}
              >
                {pending ? "Quoting…" : "Lock quote"}
              </button>
              <button
                className="btn btn-lime"
                type="button"
                disabled={!quoteId || seconds <= 0 || pending || (requiresPin && pin.length !== 6)}
                onClick={() => void accept()}
              >
                Accept
              </button>
            </div>
          </div>
        )}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </div>
    </AppShell>
  );
}
