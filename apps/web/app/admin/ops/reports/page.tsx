"use client";

import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Snapshot = Awaited<ReturnType<typeof api.opsReports>>;

export default function AdminReportsPage() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setLoading(true);
    void api
      .opsReports()
      .then((r) => {
        setData(r);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <AdminChrome
      title="Reports"
      subtitle="On-demand ops snapshots from live ledger tables."
      active="/admin/ops/reports"
    >
      <button type="button" className="btn btn-ghost btn-sm" style={{ marginBottom: 12 }} onClick={load}>
        Refresh snapshot
      </button>

      {loading ? <LoadingBlock label="Generating…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error && data ? (
        <>
          <p className="muted small">
            Generated {new Date(data.generatedAt).toLocaleString()} · {data.note}
          </p>
          <div className="grid3" style={{ marginTop: 12 }}>
            <div className="card">
              <h3>Revenue proxy</h3>
              <div className="kv" style={{ marginTop: 10 }}>
                <div>
                  <span>Credited deposits</span>
                  <b className="num">{data.revenueProxy.creditedDeposits}</b>
                </div>
                <div>
                  <span>Settled gift cards</span>
                  <b className="num">{data.revenueProxy.settledGiftCards}</b>
                </div>
                <div>
                  <span>Settled bills</span>
                  <b className="num">{data.revenueProxy.settledBills}</b>
                </div>
              </div>
            </div>
            <div className="card">
              <h3>Growth</h3>
              <div className="kv" style={{ marginTop: 10 }}>
                <div>
                  <span>Users</span>
                  <b className="num">{data.growth.users}</b>
                </div>
                <div>
                  <span>Organizations</span>
                  <b className="num">{data.growth.organizations}</b>
                </div>
                <div>
                  <span>Active cards</span>
                  <b className="num">{data.growth.activeCards}</b>
                </div>
              </div>
            </div>
            <div className="card">
              <h3>Ops queue</h3>
              <div className="kv" style={{ marginTop: 10 }}>
                <div>
                  <span>Pending payouts</span>
                  <b className="num">{data.ops.pendingPayouts}</b>
                </div>
              </div>
            </div>
          </div>

          <h3 style={{ marginTop: 20, marginBottom: 8 }}>Customer liabilities</h3>
          <div className="tablewrap">
            <table className="stack">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th className="n">Available</th>
                  <th className="n">Held</th>
                </tr>
              </thead>
              <tbody>
                {data.liabilities.map((w) => (
                  <tr key={w.assetCode}>
                    <td data-l="Asset">
                      <b>{w.assetCode}</b>
                    </td>
                    <td className="n" data-l="Available">
                      {formatMinor(w.availableMinor, w.assetCode)}
                    </td>
                    <td className="n" data-l="Held">
                      {formatMinor(w.heldMinor, w.assetCode)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.liabilities.length === 0 ? <p className="muted">No wallet balances.</p> : null}
          </div>
        </>
      ) : null}
    </AdminChrome>
  );
}
