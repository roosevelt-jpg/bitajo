"use client";

import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Row = {
  id: string;
  type: string;
  user: string;
  assetCode: string;
  amountMinor: string;
  feeMinor: string;
  status: string;
  createdAt: string;
};

export default function AdminTransactionsPage() {
  const [q, setQ] = useState("");
  const [product, setProduct] = useState("");
  const [status, setStatus] = useState("");
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    void api
      .opsTransactions({
        q: q || undefined,
        product: product || undefined,
        status: status || undefined,
      })
      .then((r) => {
        setItems(r.items);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, [q, product, status]);

  return (
    <AdminChrome
      title="Transactions"
      subtitle="All money movement across products."
      active="/admin/ops/transactions"
    >
      <div className="row" style={{ flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Reference, user…"
          style={{ maxWidth: 280 }}
        />
        <select value={product} onChange={(e) => setProduct(e.target.value)} style={{ width: "auto" }}>
          <option value="">All products</option>
          <option value="deposit">Deposit / USD</option>
          <option value="payout">Bank payout</option>
          <option value="transfer">Transfer</option>
          <option value="crypto">Crypto</option>
          <option value="gift">Gift card</option>
          <option value="bills">Bills</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: "auto" }}>
          <option value="">Any status</option>
          <option value="PENDING">Pending</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="CREDITED">Credited</option>
          <option value="SETTLED">Settled</option>
          <option value="POSTED">Posted</option>
          <option value="FAILED">Failed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? <LoadingBlock label="Loading transactions…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <div className="tablewrap">
          <table className="stack">
            <thead>
              <tr>
                <th>Reference</th>
                <th>User</th>
                <th>Type</th>
                <th className="n">Amount</th>
                <th className="n">Fee</th>
                <th>Status</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={`${row.type}-${row.id}`}>
                  <td data-l="Reference">
                    <b className="mono" style={{ fontSize: 12 }}>
                      {row.id.slice(0, 12)}…
                    </b>
                  </td>
                  <td data-l="User">{row.user}</td>
                  <td data-l="Type">
                    <span className="pill">{row.type}</span>
                  </td>
                  <td className="n" data-l="Amount">
                    {formatMinor(row.amountMinor, row.assetCode)} {row.assetCode}
                  </td>
                  <td className="n" data-l="Fee">
                    {formatMinor(row.feeMinor, row.assetCode)}
                  </td>
                  <td data-l="Status">
                    <span className="pill">{row.status}</span>
                  </td>
                  <td data-l="Time" className="small muted">
                    {new Date(row.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 ? <p className="muted">No transactions match.</p> : null}
        </div>
      ) : null}
    </AdminChrome>
  );
}
