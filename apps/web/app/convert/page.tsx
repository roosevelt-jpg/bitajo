"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE, type AssetCode } from "@bitajo/shared";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

type Mode = "crypto" | "fiat";

export default function ConvertPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [mode, setMode] = useState<Mode>("crypto");
  const [amount, setAmount] = useState("10");
  const [fiatDirection, setFiatDirection] = useState<"home_to_foreign" | "foreign_to_home">(
    "home_to_foreign",
  );
  const [crossHold, setCrossHold] = useState(false);
  const [homeFiat, setHomeFiat] = useState<"NGN" | "GHS">("NGN");
  const [foreignFiat, setForeignFiat] = useState<"NGN" | "GHS">("GHS");
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [toAmount, setToAmount] = useState<string | null>(null);
  const [fromAmount, setFromAmount] = useState<string | null>(null);
  const [fromAsset, setFromAsset] = useState<string>("USDT");
  const [toAsset, setToAsset] = useState<string>("NGN");
  const [seconds, setSeconds] = useState(20);
  const [pin, setPin] = useState("");
  const [requiresPin, setRequiresPin] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const pair = useMemo(() => {
    if (mode === "crypto") return `USDT/${homeFiat}`;
    if (fiatDirection === "home_to_foreign") return `${homeFiat}/${foreignFiat}`;
    return `${foreignFiat}/${homeFiat}`;
  }, [mode, homeFiat, foreignFiat, fiatDirection]);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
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
      setCountry((data.countryCode as "NG" | "GH") || "NG");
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
      setError(err instanceof Error ? err.message : "Cross-hold failed");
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
      mode === "crypto"
        ? "USDT"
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
    mode === "crypto"
      ? "USDT"
      : fiatDirection === "home_to_foreign"
        ? homeFiat
        : foreignFiat;
  const receiveHint =
    mode === "crypto"
      ? homeFiat
      : fiatDirection === "home_to_foreign"
        ? foreignFiat
        : homeFiat;

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Convert"
          subtitle={
            mode === "crypto"
              ? `Quoted USDT → ${homeFiat} with firm TTL and ledger settlement.`
              : `Quoted ${homeFiat}↔${foreignFiat} with firm TTL, PIN, and double-entry legs.`
          }
          country={country}
        />

        <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            className={mode === "crypto" ? "btn" : "btn btn-ghost"}
            type="button"
            onClick={() => {
              setMode("crypto");
              setQuoteId(null);
              setReceipt(null);
            }}
          >
            Crypto → {homeFiat}
          </button>
          <button
            className={mode === "fiat" ? "btn" : "btn btn-ghost"}
            type="button"
            disabled={!crossHold}
            onClick={() => {
              setMode("fiat");
              setQuoteId(null);
              setReceipt(null);
            }}
          >
            {homeFiat}↔{foreignFiat}
          </button>
        </div>

        {!crossHold ? (
          <div className="panel stack">
            <p className="muted" style={{ margin: 0 }}>
              Hold both NGN and GHS on one account. Deposits and local bank payouts stay in your
              home currency ({homeFiat}).
            </p>
            <button
              className="btn"
              type="button"
              disabled={pending}
              onClick={() => void enableCrossHold()}
            >
              {pending ? "Enabling…" : `Enable ${foreignFiat} cross-hold`}
            </button>
          </div>
        ) : null}

        {receipt ? (
          <div className="panel stack">
            <SuccessMark label="Convert complete" />
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              {receipt}
            </p>
            <button className="btn btn-ghost btn-block" type="button" onClick={() => setReceipt(null)}>
              New convert
            </button>
          </div>
        ) : (
          <div
            className="panel stack"
            style={{ outline: "2px solid rgba(61,220,151,0.22)" }}
          >
            <div className="row">
              <strong>
                {sellLabel} → {receiveHint}
              </strong>
              <span
                className={quoteId ? "cta-pulse" : undefined}
                aria-live="polite"
                aria-label={quoteId ? `Quote expires in ${seconds} seconds` : "No active quote"}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  border: "2px solid var(--mint)",
                  display: "grid",
                  placeItems: "center",
                  fontSize: "0.85rem",
                  color: "var(--mint)",
                }}
              >
                {quoteId ? seconds : "—"}
              </span>
            </div>

            {mode === "fiat" ? (
              <div className="field">
                <label htmlFor="dir">Direction</label>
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
              </div>
            ) : null}

            <div className="field">
              <label htmlFor="from">You sell ({sellLabel})</label>
              <input
                id="from"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            {toAmount && fromAmount ? (
              <p className="muted" style={{ margin: 0 }}>
                You receive {formatMinor(toAmount, toAsset as AssetCode)} {toAsset} for{" "}
                {formatMinor(fromAmount, fromAsset as AssetCode)} {fromAsset}
              </p>
            ) : null}
            {requiresPin ? (
              <div className="field">
                <label htmlFor="pin">Transaction PIN</label>
                <input
                  id="pin"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  autoComplete="one-time-code"
                />
              </div>
            ) : null}
            {quoteId && seconds <= 0 ? (
              <StatusMessage kind="error">Quote expired — lock a new one.</StatusMessage>
            ) : null}
            <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
              <button
                className="btn"
                type="button"
                disabled={pending || (mode === "fiat" && !crossHold)}
                onClick={() => void lockQuote()}
              >
                {pending ? "Quoting…" : "Lock quote"}
              </button>
              <button
                className="btn btn-ghost"
                type="button"
                disabled={
                  !quoteId ||
                  seconds <= 0 ||
                  pending ||
                  (requiresPin && pin.length !== 6)
                }
                onClick={() => void accept()}
              >
                Accept
              </button>
            </div>
          </div>
        )}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
