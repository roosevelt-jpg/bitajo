"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Row = {
  id: string;
  kind: "payout" | "crypto";
  user: string;
  phone: string;
  assetCode: string;
  amountMinor: string;
  destination: string;
  reasonHeld: string;
  risk: string;
  createdAt: string;
};

export default function AdminWithdrawalsPage() {
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    void api
      .opsWithdrawals()
      .then((r) => {
        setItems(r.items);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function review(row: Row, decision: "APPROVE" | "REJECT") {
    setBusy(row.id);
    setToast(null);
    try {
      const res = await api.opsWithdrawalReview(row.id, { kind: row.kind, decision });
      setToast(`${decision === "APPROVE" ? "Approved" : "Rejected"} → ${res.status}`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AdminChrome
      title="Withdrawal approvals"
      subtitle="Pending payouts and crypto withdrawals held for review."
      active="/admin/ops/withdrawals"
    >
      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {loading ? <LoadingBlock label="Loading withdrawals…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <div className="tablewrap">
          <table className="stack">
            <thead>
              <tr>
                <th>User</th>
                <th>Destination</th>
                <th className="n">Amount</th>
                <th>Reason held</th>
                <th>Risk</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={`${row.kind}-${row.id}`}>
                  <td data-l="User">
                    <b>{row.user}</b>
                    <div className="small muted">
                      {row.phone} · {row.kind}
                    </div>
                  </td>
                  <td data-l="Destination">{row.destination}</td>
                  <td className="n" data-l="Amount">
                    {formatMinor(row.amountMinor, row.assetCode)} {row.assetCode}
                  </td>
                  <td data-l="Reason">{row.reasonHeld}</td>
                  <td data-l="Risk">
                    <span
                      className="pill"
                      style={
                        row.risk === "high"
                          ? { background: "var(--danger-soft)", color: "var(--danger)" }
                          : row.risk === "medium"
                            ? { background: "var(--warn-soft)", color: "var(--warn)" }
                            : undefined
                      }
                    >
                      {row.risk}
                    </span>
                  </td>
                  <td className="n" data-l="">
                    <button
                      type="button"
                      className="btn btn-sm btn-success"
                      disabled={busy === row.id}
                      onClick={() => void review(row, "APPROVE")}
                    >
                      Approve
                    </button>{" "}
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      disabled={busy === row.id}
                      onClick={() => void review(row, "REJECT")}
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 ? <p className="muted">No pending withdrawals.</p> : null}
        </div>
      ) : null}
    </AdminChrome>
  );
}
