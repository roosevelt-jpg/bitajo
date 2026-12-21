"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { ASSET_SCALE, type AssetCode } from "@bitajo/shared";
import { StatusMessage, SuccessMark } from "@/components/ui";
import { currencySymbol } from "@/lib/currency-display";

const SETTLE = ["USD", "USDT", "USDC", "LOCAL"] as const;
type Settle = (typeof SETTLE)[number];

function money(amount: number, code: string) {
  if (!Number.isFinite(amount)) return "—";
  const digits = code === "JPY" || code === "UGX" || code === "RWF" ? 0 : 2;
  return `${amount.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits })} ${code}`;
}

export default function GetPaidPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [homeFiat, setHomeFiat] = useState("GHS");
  const [balances, setBalances] = useState<Record<string, { available: number; availableMinor: string }>>({});
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [ratesError, setRatesError] = useState<string | null>(null);
  const [invoiceCurrency, setInvoiceCurrency] = useState("EUR");
  const [invoiceAmount, setInvoiceAmount] = useState("1000");
  const [settle, setSettle] = useState<Settle>("USD");
  const [usd, setUsd] = useState<{
    accountNumber: string;
    routingNumber: string;
    bankName: string;
    accountName: string;
    swiftCode: string | null;
  } | null>(null);
  const [localVa, setLocalVa] = useState<{
    accountNumber: string;
    bankName: string | null;
    accountName: string | null;
  } | null>(null);
  const [cryptoAddress, setCryptoAddress] = useState<string | null>(null);
  const [receiveError, setReceiveError] = useState<string | null>(null);
  const [receiveBusy, setReceiveBusy] = useState(false);
  const [convertAsset, setConvertAsset] = useState<"USD" | "USDT" | "USDC">("USD");
  const [convertAmount, setConvertAmount] = useState("");
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [quoteTo, setQuoteTo] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [requiresPin, setRequiresPin] = useState(false);
  const [convertReceipt, setConvertReceipt] = useState<string | null>(null);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [enquiryName, setEnquiryName] = useState<string | null>(null);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutPin, setPayoutPin] = useState("");
  const [payoutReceipt, setPayoutReceipt] = useState<string | null>(null);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    void (async () => {
      try {
        const data = await api.getBalances(userId);
        setCountry((data.countryCode as "NG" | "GH") || "GH");
        setHomeFiat(data.homeFiat);
        const next: Record<string, { available: number; availableMinor: string }> = {};
        for (const row of data.balances) {
          next[row.assetCode] = { available: row.available, availableMinor: row.availableMinor };
        }
        setBalances(next);
      } catch (err) {
        setRatesError(err instanceof Error ? err.message : "Could not load wallets");
      }
      try {
        const table = await api.fxRates();
        setRates(table.rates);
        setRatesError(null);
      } catch {
        setRates(null);
        setRatesError("Live rates are unavailable right now.");
      }
    })();
  }, [router]);

  const currencies = useMemo(() => {
    const codes = Object.keys(rates ?? {}).filter((code) => /^[A-Z]{3}$/.test(code));
    codes.sort();
    return codes.length ? codes : ["USD", "EUR", "GBP", "CAD", "AUD", "AED", "NGN", "GHS"];
  }, [rates]);

  const invoice = Number(invoiceAmount);
  const invoiceRate = rates?.[invoiceCurrency];
  const homeRate = rates?.[homeFiat];
  const usdDue =
    rates && invoiceRate && invoice > 0 ? invoice / invoiceRate : null;
  const localDue =
    rates && invoiceRate && homeRate && invoice > 0 ? (invoice / invoiceRate) * homeRate : null;

  async function openReceive() {
    const userId = loadUserId();
    if (!userId) return;
    setReceiveBusy(true);
    setReceiveError(null);
    try {
      if (settle === "USD") {
        setUsd(await api.ensureUsdAccount(userId));
      } else if (settle === "LOCAL") {
        const va = await api.ensureVirtualAccount(userId);
        setLocalVa(va);
      } else {
        const ensured = await api.ensureCryptoAddresses(userId);
        const row = ensured.items.find((item) => item.assetCode === settle);
        setCryptoAddress(row?.address ?? null);
        if (!row?.address) setReceiveError(`${settle} receive address is unavailable right now.`);
      }
    } catch (err) {
      setReceiveError(err instanceof Error ? err.message : "Receive details are unavailable right now.");
    } finally {
      setReceiveBusy(false);
    }
  }

  async function lockConvert() {
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setConvertError(null);
    setConvertReceipt(null);
    try {
      const scale = ASSET_SCALE[convertAsset as AssetCode];
      const fromAmountMinor = BigInt(Math.round(Number(convertAmount) * 10 ** scale)).toString();
      const quote = await api.quote({
        userId,
        pair: `${convertAsset}/${homeFiat}`,
        side: "sell",
        fromAmountMinor,
      });
      setQuoteId(quote.id);
      setQuoteTo(quote.toAmountMinor);
      setRequiresPin(Boolean(quote.requiresPin));
      setPin("");
    } catch (err) {
      setQuoteId(null);
      setConvertError(err instanceof Error ? err.message : "Could not lock a quote");
    } finally {
      setPending(false);
    }
  }

  async function acceptConvert() {
    const userId = loadUserId();
    if (!userId || !quoteId) return;
    setPending(true);
    setConvertError(null);
    try {
      const res = await api.acceptQuote({
        userId,
        quoteId,
        pin: requiresPin ? pin : undefined,
      });
      setConvertReceipt(
        `Converted ${formatMinor(res.fromAmountMinor, res.fromAsset as AssetCode)} ${res.fromAsset} to ${formatMinor(res.toAmountMinor, res.toAsset as AssetCode)} ${res.toAsset}.`,
      );
      setQuoteId(null);
      const data = await api.getBalances(userId);
      const next: Record<string, { available: number; availableMinor: string }> = {};
      for (const row of data.balances) {
        next[row.assetCode] = { available: row.available, availableMinor: row.availableMinor };
      }
      setBalances(next);
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : "Convert failed");
    } finally {
      setPending(false);
    }
  }

  async function enquire() {
    const userId = loadUserId();
    if (!userId) return;
    setPayoutError(null);
    setPending(true);
    try {
      const res = await api.nameEnquiry({ userId, bankCode, accountNumber });
      setEnquiryName(res.accountName);
    } catch (err) {
      setEnquiryName(null);
      setPayoutError(err instanceof Error ? err.message : "Name enquiry failed");
    } finally {
      setPending(false);
    }
  }

  async function cashOut(e: React.FormEvent) {
    e.preventDefault();
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setPayoutError(null);
    setPayoutReceipt(null);
    try {
      const scale = ASSET_SCALE[homeFiat as AssetCode] ?? 2;
      const amountMinor = BigInt(Math.round(Number(payoutAmount) * 10 ** scale)).toString();
      const res = await api.payout({
        userId,
        amountMinor,
        bankCode,
        accountNumber,
        pin: payoutPin,
        idempotencyKey: `get-paid-${Date.now()}`,
      });
      setPayoutReceipt(
        `${formatMinor(res.payout.amountMinor, homeFiat as AssetCode)} ${homeFiat} · ${res.payout.status}`,
      );
    } catch (err) {
      setPayoutError(err instanceof Error ? err.message : "Payout failed");
    } finally {
      setPending(false);
    }
  }

  const usdBal = balances.USD?.available ?? 0;
  const localBal = balances[homeFiat]?.available ?? 0;
  const usdtBal = balances.USDT?.available ?? 0;

  return (
    <AppShell country={country} title="Get paid">
      <div className="pagettl">
        <div>
          <h1>Get paid</h1>
          <p>
            Invoice a client in their currency, receive the payment, convert it to {homeFiat}, and
            withdraw to your local bank.
          </p>
        </div>
      </div>

      <div className="panel2">
        <div className="card stackv">
          <h3>1. Invoice</h3>
          <p className="muted" style={{ margin: 0 }}>
            Price the job in the client&apos;s currency. The live rate shows the dollars to collect and
            the {homeFiat} you can cash out.
          </p>
          <label className="f">
            Client currency
            <input
              list="invoice-currencies"
              value={invoiceCurrency}
              onChange={(e) => setInvoiceCurrency(e.target.value.toUpperCase().slice(0, 3))}
            />
            <datalist id="invoice-currencies">
              {currencies.map((code) => (
                <option key={code} value={code} />
              ))}
            </datalist>
          </label>
          <label className="f">
            Amount
            <input
              inputMode="decimal"
              value={invoiceAmount}
              onChange={(e) => setInvoiceAmount(e.target.value)}
            />
          </label>
          {ratesError ? <StatusMessage kind="error">{ratesError}</StatusMessage> : null}
          <div className="kv">
            <div>
              <span>Collect in dollars</span>
              <b>{usdDue != null ? money(usdDue, "USD") : "—"}</b>
            </div>
            <div>
              <span>Local value</span>
              <b>{localDue != null ? money(localDue, homeFiat) : "—"}</b>
            </div>
          </div>
          <p className="muted small" style={{ margin: 0 }}>
            This is the live mid value. The amount you receive is locked when you convert.
          </p>
        </div>

        <div className="card stackv">
          <h3>2. Receive</h3>
          <p className="muted" style={{ margin: 0 }}>
            Sawa credits dollars, stablecoins, or {homeFiat}. For any other invoice currency, ask the
            client to send the dollar amount above.
          </p>
          <label className="f">
            Payment lands as
            <select value={settle} onChange={(e) => setSettle(e.target.value as Settle)}>
              <option value="USD">US dollars</option>
              <option value="USDT">USDT</option>
              <option value="USDC">USDC</option>
              <option value="LOCAL">{homeFiat} bank transfer</option>
            </select>
          </label>
          <button className="btn btn-primary" type="button" disabled={receiveBusy} onClick={() => void openReceive()}>
            {receiveBusy ? "Opening…" : "Show receive details"}
          </button>
          {usd && settle === "USD" ? (
            <div className="kv">
              <div><span>Account name</span><b>{usd.accountName}</b></div>
              <div><span>Account number</span><b className="num">{usd.accountNumber}</b></div>
              <div><span>Routing</span><b className="num">{usd.routingNumber}</b></div>
              {usd.swiftCode ? <div><span>SWIFT</span><b className="num">{usd.swiftCode}</b></div> : null}
              <div><span>Bank</span><b>{usd.bankName}</b></div>
              {usdDue != null && invoiceCurrency !== "USD" ? (
                <div><span>Ask the client to send</span><b>{money(usdDue, "USD")}</b></div>
              ) : null}
            </div>
          ) : null}
          {localVa && settle === "LOCAL" ? (
            <div className="kv">
              <div><span>Bank</span><b>{localVa.bankName || "Partner bank"}</b></div>
              <div><span>Account name</span><b>{localVa.accountName || "Sawa"}</b></div>
              <div><span>Account number</span><b className="num">{localVa.accountNumber}</b></div>
            </div>
          ) : null}
          {cryptoAddress && (settle === "USDT" || settle === "USDC") ? (
            <div className="kv">
              <div><span>{settle} address</span><b className="num">{cryptoAddress}</b></div>
            </div>
          ) : null}
          {receiveError ? <StatusMessage kind="error">{receiveError}</StatusMessage> : null}
        </div>
      </div>

      <div className="panel2">
        <div className="card stackv">
          <h3>3. Convert to {homeFiat}</h3>
          <div className="kv">
            <div><span>USD available</span><b>{money(usdBal, "USD")}</b></div>
            <div><span>USDT available</span><b>{money(usdtBal, "USDT")}</b></div>
            <div><span>{homeFiat} available</span><b>{money(localBal, homeFiat)}</b></div>
          </div>
          {convertReceipt ? (
            <div className="stub">
              <SuccessMark label="Convert complete" />
              <p className="muted" style={{ margin: 0 }}>{convertReceipt}</p>
            </div>
          ) : (
            <>
              <label className="f">
                Convert from
                <select
                  value={convertAsset}
                  onChange={(e) => {
                    setConvertAsset(e.target.value as "USD" | "USDT" | "USDC");
                    setQuoteId(null);
                  }}
                >
                  <option value="USD">USD</option>
                  <option value="USDT">USDT</option>
                  <option value="USDC">USDC</option>
                </select>
              </label>
              <label className="f">
                Amount
                <input
                  inputMode="decimal"
                  value={convertAmount}
                  onChange={(e) => {
                    setConvertAmount(e.target.value);
                    setQuoteId(null);
                  }}
                />
              </label>
              {quoteTo ? (
                <p className="muted" style={{ margin: 0 }}>
                  You receive {formatMinor(quoteTo, homeFiat as AssetCode)} {currencySymbol(homeFiat)}
                </p>
              ) : null}
              {requiresPin ? (
                <label className="f">
                  Transaction PIN
                  <input
                    inputMode="numeric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                </label>
              ) : null}
              <div className="row">
                <button className="btn btn-primary" type="button" disabled={pending || !convertAmount} onClick={() => void lockConvert()}>
                  Lock quote
                </button>
                <button
                  className="btn btn-lime"
                  type="button"
                  disabled={!quoteId || pending || (requiresPin && pin.length !== 6)}
                  onClick={() => void acceptConvert()}
                >
                  Convert
                </button>
              </div>
            </>
          )}
          {convertError ? <StatusMessage kind="error">{convertError}</StatusMessage> : null}
        </div>

        <div className="card stackv">
          <h3>4. Withdraw to your bank</h3>
          <p className="muted" style={{ margin: 0 }}>
            Send {homeFiat} to a {country === "NG" ? "Nigerian" : "Ghanaian"} bank account.
          </p>
          {payoutReceipt ? (
            <div className="stub">
              <SuccessMark label="Payout submitted" />
              <p className="muted" style={{ margin: 0 }}>{payoutReceipt}</p>
              <button className="btn btn-primary" type="button" onClick={() => setPayoutReceipt(null)}>
                New withdrawal
              </button>
            </div>
          ) : (
            <form className="stackv" onSubmit={(e) => void cashOut(e)}>
              <label className="f">
                Bank code
                <input value={bankCode} onChange={(e) => setBankCode(e.target.value)} required />
              </label>
              <label className="f">
                Account number
                <input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} required />
                {enquiryName ? <span className="hint up">{enquiryName}</span> : null}
              </label>
              <button className="btn btn-ghost btn-sm" type="button" disabled={pending || !bankCode || !accountNumber} onClick={() => void enquire()}>
                Name enquiry
              </button>
              <label className="f">
                Amount ({homeFiat})
                <input inputMode="decimal" value={payoutAmount} onChange={(e) => setPayoutAmount(e.target.value)} required />
              </label>
              <label className="f">
                Transaction PIN
                <input
                  inputMode="numeric"
                  maxLength={6}
                  value={payoutPin}
                  onChange={(e) => setPayoutPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
              </label>
              <button className="btn btn-lime" type="submit" disabled={pending || payoutPin.length !== 6}>
                Withdraw
              </button>
            </form>
          )}
          {payoutError ? <StatusMessage kind="error">{payoutError}</StatusMessage> : null}
          <Link href="/withdraw" className="btn btn-ghost btn-sm">Open cash out</Link>
        </div>
      </div>
    </AppShell>
  );
}
