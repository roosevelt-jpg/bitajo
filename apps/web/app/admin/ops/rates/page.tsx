"use client";

import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type CryptoRow = {
  asset: string;
  marketUsd: number;
  buySpreadPct: number;
  sellSpreadPct: number;
  live: boolean;
};

type FxRow = {
  pair: string;
  buy: number;
  sell: number;
  buySpreadPct: number;
  sellSpreadPct: number;
  maxSpreadPct: number;
};

type GcRow = {
  card: string;
  country: string;
  type: string;
  rateNgnPerUsd: number;
  active: boolean;
};

type Fees = {
  ngnWithdrawalMinor: number;
  freeWithdrawalsPerMonth: number;
  usdDepositFeePct: number;
  cardCreationUsdMinor: number;
  cardMonthlyUsdMinor: number;
  cardFundingPct: number;
  convertFeeBps: number;
  billFeePct: number;
};

type GiftCardMargins = {
  sellMarkupPct: number;
  sellFixedFeeMinor: number;
  buyMarkupPct: number;
};

type Quote = {
  id: string;
  pair: string;
  side: string;
  fromAsset: string;
  toAsset: string;
  fromAmountMinor: string;
  toAmountMinor: string;
  rateScaled: string;
  expiresAt: string;
};

export default function AdminRatesPage() {
  const [tab, setTab] = useState<"profit" | "crypto" | "fx" | "gc" | "fees">("profit");
  const [usdNgnBase, setUsdNgnBase] = useState(1598);
  const [crypto, setCrypto] = useState<CryptoRow[]>([]);
  const [fx, setFx] = useState<FxRow[]>([]);
  const [giftCards, setGiftCards] = useState<GcRow[]>([]);
  const [giftCardMargins, setGiftCardMargins] = useState<GiftCardMargins>({
    sellMarkupPct: 3,
    sellFixedFeeMinor: 0,
    buyMarkupPct: 2,
  });
  const [fees, setFees] = useState<Fees | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    void api
      .opsRates()
      .then((r) => {
        setUsdNgnBase(r.config.usdNgnBase);
        setCrypto(r.config.crypto);
        setFx(
          r.config.fx.map((row) => ({
            ...row,
            buySpreadPct: row.buySpreadPct ?? 0.8,
            sellSpreadPct: row.sellSpreadPct ?? 0.9,
            maxSpreadPct: row.maxSpreadPct ?? 2.5,
          })),
        );
        setGiftCards(r.config.giftCards);
        setGiftCardMargins(
          r.config.giftCardMargins ?? {
            sellMarkupPct: 3,
            sellFixedFeeMinor: 0,
            buyMarkupPct: 2,
          },
        );
        setFees({
          ...r.config.fees,
          convertFeeBps: r.config.fees.convertFeeBps ?? 50,
          billFeePct: r.config.fees.billFeePct ?? 1,
        });
        setQuotes(r.quotes);
        setNote(r.note);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  async function publish() {
    if (!fees) return;
    setBusy(true);
    setToast(null);
    try {
      await api.opsSaveRates({
        usdNgnBase,
        btcUsd: crypto.find((c) => c.asset === "BTC")?.marketUsd ?? 96420,
        usdtUsd: crypto.find((c) => c.asset === "USDT")?.marketUsd ?? 1,
        crypto,
        fx,
        giftCards,
        giftCardMargins,
        fees,
      });
      setToast("Rates published");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminChrome
      title="Rates and fees"
      subtitle="Profit caps live on the Profit tab. Spreads apply to live convert, cards, bills, and gift cards."
      active="/admin/ops/rates"
    >
      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {loading ? <LoadingBlock label="Loading rates…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error && fees ? (
        <>
          <div className="row" style={{ marginBottom: 12, justifyContent: "space-between" }}>
            <p className="muted small" style={{ margin: 0 }}>
              {note}
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy}
              onClick={() => void publish()}
            >
              Publish changes
            </button>
          </div>

          <div className="card">
            <div className="seg">
              {(
                [
                  ["profit", "Profit"],
                  ["crypto", "Crypto"],
                  ["fx", "Fiat (FX)"],
                  ["gc", "Gift cards"],
                  ["fees", "Fees"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={tab === id ? "on" : undefined}
                  onClick={() => setTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === "profit" && fees ? (
              <div className="stackv" style={{ paddingTop: 14, gap: 14 }}>
                <p className="small muted" style={{ margin: 0 }}>
                  Set the profit Sawa keeps on each product. FX and crypto spreads are capped by the
                  max column, then the convert fee is added. Publish to apply them to live quotes.
                </p>
                <div className="grid3">
                  <label className="f">
                    Convert fee (bps)
                    <input
                      type="number"
                      min={0}
                      value={fees.convertFeeBps}
                      onChange={(e) => setFees({ ...fees, convertFeeBps: Number(e.target.value) })}
                    />
                  </label>
                  <label className="f">
                    Bill profit %
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={fees.billFeePct}
                      onChange={(e) => setFees({ ...fees, billFeePct: Number(e.target.value) })}
                    />
                  </label>
                  <label className="f">
                    Gift card sell markup %
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={giftCardMargins.sellMarkupPct}
                      onChange={(e) =>
                        setGiftCardMargins({ ...giftCardMargins, sellMarkupPct: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="f">
                    Gift card buy margin %
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={giftCardMargins.buyMarkupPct}
                      onChange={(e) =>
                        setGiftCardMargins({ ...giftCardMargins, buyMarkupPct: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="f">
                    Card creation (¢)
                    <input
                      type="number"
                      min={0}
                      value={fees.cardCreationUsdMinor}
                      onChange={(e) => setFees({ ...fees, cardCreationUsdMinor: Number(e.target.value) })}
                    />
                  </label>
                  <label className="f">
                    Card funding %
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={fees.cardFundingPct}
                      onChange={(e) => setFees({ ...fees, cardFundingPct: Number(e.target.value) })}
                    />
                  </label>
                </div>
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>FX pair</th>
                        <th className="n">Buy spread %</th>
                        <th className="n">Sell spread %</th>
                        <th className="n">Max cap %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fx.map((row, idx) => (
                        <tr key={row.pair}>
                          <td>{row.pair}</td>
                          {(["buySpreadPct", "sellSpreadPct", "maxSpreadPct"] as const).map((field) => (
                            <td className="n" key={field}>
                              <input
                                type="number"
                                step="0.1"
                                min={0}
                                style={{ width: 80, textAlign: "right" }}
                                value={row[field]}
                                onChange={(e) => {
                                  const next = [...fx];
                                  next[idx] = { ...row, [field]: Number(e.target.value) };
                                  setFx(next);
                                }}
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Crypto</th>
                        <th className="n">Buy spread %</th>
                        <th className="n">Sell spread %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {crypto.map((row, idx) => (
                        <tr key={row.asset}>
                          <td>{row.asset}</td>
                          <td className="n">
                            <input
                              type="number"
                              step="0.1"
                              min={0}
                              style={{ width: 80, textAlign: "right" }}
                              value={row.buySpreadPct}
                              onChange={(e) => {
                                const next = [...crypto];
                                next[idx] = { ...row, buySpreadPct: Number(e.target.value) };
                                setCrypto(next);
                              }}
                            />
                          </td>
                          <td className="n">
                            <input
                              type="number"
                              step="0.1"
                              min={0}
                              style={{ width: 80, textAlign: "right" }}
                              value={row.sellSpreadPct}
                              onChange={(e) => {
                                const next = [...crypto];
                                next[idx] = { ...row, sellSpreadPct: Number(e.target.value) };
                                setCrypto(next);
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {tab === "crypto" ? (
              <div style={{ paddingTop: 14 }}>
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Asset</th>
                        <th className="n">Market (USD)</th>
                        <th className="n">Buy spread %</th>
                        <th className="n">Sell spread %</th>
                        <th className="n">User buys (₦)</th>
                        <th className="n">User sells (₦)</th>
                        <th>Live</th>
                      </tr>
                    </thead>
                    <tbody>
                      {crypto.map((row, idx) => {
                        const buyNgn = Math.round(
                          row.marketUsd * usdNgnBase * (1 + row.buySpreadPct / 100),
                        );
                        const sellNgn = Math.round(
                          row.marketUsd * usdNgnBase * (1 - row.sellSpreadPct / 100),
                        );
                        return (
                          <tr key={row.asset}>
                            <td>
                              <b>{row.asset}</b>
                            </td>
                            <td className="n">
                              <input
                                type="number"
                                style={{ width: 110, textAlign: "right" }}
                                value={row.marketUsd}
                                onChange={(e) => {
                                  const next = [...crypto];
                                  next[idx] = { ...row, marketUsd: Number(e.target.value) };
                                  setCrypto(next);
                                }}
                              />
                            </td>
                            <td className="n">
                              <input
                                type="number"
                                step="0.1"
                                style={{ width: 80, textAlign: "right" }}
                                value={row.buySpreadPct}
                                onChange={(e) => {
                                  const next = [...crypto];
                                  next[idx] = { ...row, buySpreadPct: Number(e.target.value) };
                                  setCrypto(next);
                                }}
                              />
                            </td>
                            <td className="n">
                              <input
                                type="number"
                                step="0.1"
                                style={{ width: 80, textAlign: "right" }}
                                value={row.sellSpreadPct}
                                onChange={(e) => {
                                  const next = [...crypto];
                                  next[idx] = { ...row, sellSpreadPct: Number(e.target.value) };
                                  setCrypto(next);
                                }}
                              />
                            </td>
                            <td className="n">{buyNgn.toLocaleString()}</td>
                            <td className="n">{sellNgn.toLocaleString()}</td>
                            <td>
                              <input
                                type="checkbox"
                                className="switch"
                                checked={row.live}
                                onChange={(e) => {
                                  const next = [...crypto];
                                  next[idx] = { ...row, live: e.target.checked };
                                  setCrypto(next);
                                }}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <label className="f" style={{ maxWidth: 220, marginTop: 14 }}>
                  USD/NGN base
                  <input
                    type="number"
                    value={usdNgnBase}
                    onChange={(e) => setUsdNgnBase(Number(e.target.value))}
                  />
                </label>
              </div>
            ) : null}

            {tab === "fx" ? (
              <div className="tablewrap" style={{ paddingTop: 14 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Pair</th>
                      <th className="n">Buy</th>
                      <th className="n">Sell</th>
                      <th className="n">Buy spread %</th>
                      <th className="n">Sell spread %</th>
                      <th className="n">Cap %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fx.map((row, idx) => (
                      <tr key={row.pair}>
                        <td>{row.pair}</td>
                        <td className="n">
                          <input
                            type="number"
                            step="0.01"
                            style={{ width: 110, textAlign: "right" }}
                            value={row.buy}
                            onChange={(e) => {
                              const next = [...fx];
                              next[idx] = { ...row, buy: Number(e.target.value) };
                              setFx(next);
                            }}
                          />
                        </td>
                        <td className="n">
                          <input
                            type="number"
                            step="0.01"
                            style={{ width: 110, textAlign: "right" }}
                            value={row.sell}
                            onChange={(e) => {
                              const next = [...fx];
                              next[idx] = { ...row, sell: Number(e.target.value) };
                              setFx(next);
                            }}
                          />
                        </td>
                        {(["buySpreadPct", "sellSpreadPct", "maxSpreadPct"] as const).map((field) => (
                          <td className="n" key={field}>
                            <input
                              type="number"
                              step="0.1"
                              min={0}
                              style={{ width: 80, textAlign: "right" }}
                              value={row[field]}
                              onChange={(e) => {
                                const next = [...fx];
                                next[idx] = { ...row, [field]: Number(e.target.value) };
                                setFx(next);
                              }}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {tab === "gc" ? (
              <div style={{ paddingTop: 14 }}>
                <div className="card soft stackv" style={{ marginBottom: 14 }}>
                  <h3 style={{ margin: 0 }}>Sawa profit / markup</h3>
                  <p className="small muted" style={{ margin: 0 }}>
                    Applied after Cardtonic/mock partner quote on sell, and on top of catalog face on
                    buy. Invalid or missing values fail closed to 3% sell / 2% buy.
                  </p>
                  <div className="grid3">
                    <label className="f">
                      Sell markup %
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        value={giftCardMargins.sellMarkupPct}
                        onChange={(e) =>
                          setGiftCardMargins({
                            ...giftCardMargins,
                            sellMarkupPct: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <label className="f">
                      Sell fixed fee (minor)
                      <input
                        type="number"
                        min={0}
                        value={giftCardMargins.sellFixedFeeMinor}
                        onChange={(e) =>
                          setGiftCardMargins({
                            ...giftCardMargins,
                            sellFixedFeeMinor: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <label className="f">
                      Buy margin %
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        value={giftCardMargins.buyMarkupPct}
                        onChange={(e) =>
                          setGiftCardMargins({
                            ...giftCardMargins,
                            buyMarkupPct: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Card</th>
                        <th>Country</th>
                        <th>Type</th>
                        <th className="n">Rate (₦ per $)</th>
                        <th>Active</th>
                      </tr>
                    </thead>
                    <tbody>
                      {giftCards.map((row, idx) => (
                        <tr key={`${row.card}-${row.type}`}>
                          <td>{row.card}</td>
                          <td>{row.country}</td>
                          <td>{row.type}</td>
                          <td className="n">
                            <input
                              type="number"
                              style={{ width: 110, textAlign: "right" }}
                              value={row.rateNgnPerUsd}
                              onChange={(e) => {
                                const next = [...giftCards];
                                next[idx] = { ...row, rateNgnPerUsd: Number(e.target.value) };
                                setGiftCards(next);
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              className="switch"
                              checked={row.active}
                              onChange={(e) => {
                                const next = [...giftCards];
                                next[idx] = { ...row, active: e.target.checked };
                                setGiftCards(next);
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {tab === "fees" ? (
              <div className="grid3" style={{ paddingTop: 14 }}>
                <label className="f">
                  Naira withdrawal fee (kobo)
                  <input
                    type="number"
                    value={fees.ngnWithdrawalMinor}
                    onChange={(e) =>
                      setFees({ ...fees, ngnWithdrawalMinor: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="f">
                  Free withdrawals / month
                  <input
                    type="number"
                    value={fees.freeWithdrawalsPerMonth}
                    onChange={(e) =>
                      setFees({ ...fees, freeWithdrawalsPerMonth: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="f">
                  USD deposit fee %
                  <input
                    type="number"
                    value={fees.usdDepositFeePct}
                    onChange={(e) =>
                      setFees({ ...fees, usdDepositFeePct: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="f">
                  Card creation (¢)
                  <input
                    type="number"
                    value={fees.cardCreationUsdMinor}
                    onChange={(e) =>
                      setFees({ ...fees, cardCreationUsdMinor: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="f">
                  Card monthly (¢)
                  <input
                    type="number"
                    value={fees.cardMonthlyUsdMinor}
                    onChange={(e) =>
                      setFees({ ...fees, cardMonthlyUsdMinor: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="f">
                  Card funding %
                  <input
                    type="number"
                    value={fees.cardFundingPct}
                    onChange={(e) =>
                      setFees({ ...fees, cardFundingPct: Number(e.target.value) })
                    }
                  />
                </label>
              </div>
            ) : null}
          </div>

          <h3 style={{ marginTop: 20, marginBottom: 8 }}>Open quotes</h3>
          <div className="tablewrap">
            <table className="stack">
              <thead>
                <tr>
                  <th>Pair</th>
                  <th>Side</th>
                  <th className="n">From</th>
                  <th className="n">To</th>
                  <th>Expires</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.id}>
                    <td data-l="Pair">
                      <b>{q.pair}</b>
                    </td>
                    <td data-l="Side">{q.side}</td>
                    <td className="n" data-l="From">
                      {formatMinor(q.fromAmountMinor, q.fromAsset)} {q.fromAsset}
                    </td>
                    <td className="n" data-l="To">
                      {formatMinor(q.toAmountMinor, q.toAsset)} {q.toAsset}
                    </td>
                    <td data-l="Expires" className="small muted">
                      {new Date(q.expiresAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {quotes.length === 0 ? <p className="muted">No open quotes.</p> : null}
          </div>
        </>
      ) : null}
    </AdminChrome>
  );
}
