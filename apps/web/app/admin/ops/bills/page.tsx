"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Route = {
  category: string;
  primary: string;
  fallback: string;
  commission: string;
  enabled: boolean;
  successPct1h: number | null;
};

type Payment = {
  id: string;
  email: string;
  category: string;
  billerName: string;
  assetCode: string;
  amountMinor: string;
  status: string;
  provider: string;
  createdAt: string;
};

export default function AdminBillsPage() {
  const [routing, setRouting] = useState<Route[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    void api
      .opsBills()
      .then((r) => {
        setRouting(r.routing);
        setPayments(r.payments);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleEnabled(idx: number) {
    const next = routing.map((r, i) => (i === idx ? { ...r, enabled: !r.enabled } : r));
    setRouting(next);
    setBusy(true);
    setToast(null);
    try {
      await api.opsSaveBillsRouting(
        next.map(({ category, primary, fallback, commission, enabled }) => ({
          category,
          primary,
          fallback,
          commission,
          enabled,
        })),
      );
      setToast("Routing saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
      load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminChrome
      title="Bills providers"
      subtitle="Route traffic and switch providers when one degrades."
      active="/admin/ops/bills"
    >
      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {loading ? <LoadingBlock label="Loading bills…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <>
          <div className="tablewrap">
            <table className="stack">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Primary</th>
                  <th>Fallback</th>
                  <th className="n">Success (1h)</th>
                  <th className="n">Commission</th>
                  <th>Enabled</th>
                </tr>
              </thead>
              <tbody>
                {routing.map((row, idx) => (
                  <tr key={row.category}>
                    <td data-l="Category">
                      <b>{row.category}</b>
                    </td>
                    <td data-l="Primary">{row.primary}</td>
                    <td data-l="Fallback">{row.fallback}</td>
                    <td
                      className="n"
                      data-l="Success"
                      style={
                        row.successPct1h != null && row.successPct1h < 96
                          ? { color: "var(--warn)" }
                          : undefined
                      }
                    >
                      {row.successPct1h == null ? "—" : `${row.successPct1h}%`}
                    </td>
                    <td className="n" data-l="Commission">
                      {row.commission}
                    </td>
                    <td data-l="Enabled">
                      <input
                        type="checkbox"
                        className="switch"
                        checked={row.enabled}
                        disabled={busy}
                        aria-label={`Enable ${row.category}`}
                        onChange={() => void toggleEnabled(idx)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ marginTop: 24, marginBottom: 8 }}>Recent payments</h3>
          <div className="tablewrap">
            <table className="stack">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Biller</th>
                  <th className="n">Amount</th>
                  <th>Status</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td data-l="User">{p.email}</td>
                    <td data-l="Biller">
                      {p.billerName}
                      <div className="small muted">{p.category}</div>
                    </td>
                    <td className="n" data-l="Amount">
                      {formatMinor(p.amountMinor, p.assetCode)} {p.assetCode}
                    </td>
                    <td data-l="Status">
                      <span className="pill">{p.status}</span>
                    </td>
                    <td data-l="Time" className="small muted">
                      {new Date(p.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {payments.length === 0 ? <p className="muted">No bill payments yet.</p> : null}
          </div>
        </>
      ) : null}
    </AdminChrome>
  );
}
