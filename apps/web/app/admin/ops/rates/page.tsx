"use client";

import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Quote = {
  id: string;
  pair: string;
  side: string;
  fromAsset: string;
  toAsset: string;
  fromAmountMinor: string;
  toAmountMinor: string;
  rateScaled: string;
  feeMinor: string;
  expiresAt: string;
  createdAt: string;
};

export default function AdminRatesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [sample, setSample] = useState({ USD_NGN: 0, BTC_USD: 0, USDT_USD: 0 });
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api
      .opsRates()
      .then((r) => {
        setQuotes(r.quotes);
        setSample(r.sample);
        setNote(r.note);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminChrome
      title="Rates and fees"
      subtitle="Base prices from the market feed. Spread edits land later."
      active="/admin/ops/rates"
    >
      {loading ? <LoadingBlock label="Loading rates…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <>
          <div className="grid3" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="kpi">
                <span className="l">USD / NGN base</span>
                <span className="v">{sample.USD_NGN.toLocaleString()}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="l">BTC / USD</span>
                <span className="v">{sample.BTC_USD.toLocaleString()}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="l">USDT / USD</span>
                <span className="v">{sample.USDT_USD}</span>
              </div>
            </div>
          </div>

          <p className="muted small" style={{ marginBottom: 12 }}>
            {note}
          </p>

          <div className="tablewrap">
            <table className="stack">
              <thead>
                <tr>
                  <th>Pair</th>
                  <th>Side</th>
                  <th className="n">From</th>
                  <th className="n">To</th>
                  <th className="n">Rate (×1e8)</th>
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
                    <td className="n" data-l="Rate">
                      {q.rateScaled}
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
