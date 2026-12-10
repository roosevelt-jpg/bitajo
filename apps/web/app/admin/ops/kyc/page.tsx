"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Row = {
  id: string;
  userId: string;
  email: string;
  phone: string;
  countryCode: string;
  tierTarget: string;
  currentTier: string;
  status: string;
  waitingMinutes: number;
  docs: string[];
  openHits: string[];
};

export default function AdminKycQueuePage() {
  const [tab, setTab] = useState<"pending" | "APPROVED" | "REJECTED">("pending");
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    void api
      .opsKycQueue(tab === "pending" ? undefined : tab)
      .then((r) => {
        setItems(r.items);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <AdminChrome
      title="KYC reviews"
      subtitle="Staff queue — approve/reject is ops-gated (not public /kyc/decide)."
      active="/admin/ops/kyc"
    >
      <div className="seg">
        <button type="button" className={tab === "pending" ? "on" : undefined} onClick={() => setTab("pending")}>
          Pending
        </button>
        <button type="button" className={tab === "APPROVED" ? "on" : undefined} onClick={() => setTab("APPROVED")}>
          Approved
        </button>
        <button type="button" className={tab === "REJECTED" ? "on" : undefined} onClick={() => setTab("REJECTED")}>
          Rejected
        </button>
      </div>

      {loading ? <LoadingBlock label="Loading queue…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <div className="tablewrap">
          <table className="stack">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Tier</th>
                <th>Checks</th>
                <th>Waiting</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id}>
                  <td data-l="Applicant">
                    <b>{row.email}</b>
                    <div className="small muted">
                      {row.phone} · {row.countryCode}
                    </div>
                  </td>
                  <td data-l="Tier">
                    {row.tierTarget} <span className="muted">(now {row.currentTier})</span>
                  </td>
                  <td data-l="Checks">
                    {row.docs.map((d) => (
                      <span key={d} className="pill up" style={{ marginRight: 4 }}>
                        {d}
                      </span>
                    ))}
                    {row.openHits.map((h) => (
                      <span key={h} className="pill" style={{ marginRight: 4, background: "var(--warn-soft)", color: "var(--warn)" }}>
                        {h}
                      </span>
                    ))}
                  </td>
                  <td data-l="Waiting" className="num">
                    {row.waitingMinutes} min
                  </td>
                  <td className="n" data-l="">
                    <Link className="btn btn-sm btn-primary" href={`/admin/ops/kyc/${row.id}`}>
                      Review
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 ? <p className="muted">Queue empty.</p> : null}
        </div>
      ) : null}
    </AdminChrome>
  );
}
