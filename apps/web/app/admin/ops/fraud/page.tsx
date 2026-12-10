"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";

type QueueItem = {
  id: string;
  brand: string;
  riskScore: number | null;
  countryCode: string;
  settlementAsset: string;
  settlementMinor: string;
};

export default function AdminFraudPage() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.opsFraudQueue();
      setItems(r.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function approve(id: string) {
    setBusy(true);
    try {
      const res = await api.giftCardApprove(id);
      setMessage(`Approved · ${res.order.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approve failed");
    } finally {
      setBusy(false);
    }
  }

  async function reject(id: string) {
    setBusy(true);
    try {
      const res = await api.giftCardReject(id);
      setMessage(`Rejected · ${res.order.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reject failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminChrome
      title="Gift card trades"
      subtitle="Manual review queue for sell-side gift cards."
      active="/admin/ops/fraud"
    >
      {loading ? <LoadingBlock label="Loading queue…" /> : null}
      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      {!loading ? (
        <div className="stackv">
          {items.length === 0 ? <p className="muted">Queue empty.</p> : null}
          {items.map((item) => (
            <div key={item.id} className="card row between">
              <div>
                <b>{item.brand}</b>
                <div className="small muted">
                  {item.countryCode} · risk {item.riskScore ?? "—"} ·{" "}
                  {formatMinor(item.settlementMinor, item.settlementAsset)} {item.settlementAsset}
                </div>
              </div>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                  onClick={() => void approve(item.id)}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={busy}
                  onClick={() => void reject(item.id)}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </AdminChrome>
  );
}
