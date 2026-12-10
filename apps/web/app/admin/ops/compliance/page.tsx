"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";

export default function AdminCompliancePage() {
  const [hits, setHits] = useState<
    Array<{ id: string; listName: string; userId: string | null; createdAt: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.opsScreeningHits();
      setHits(r.items);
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

  async function clear(hitId: string) {
    setBusy(true);
    try {
      await api.opsClearScreeningHit({ hitId, note: "Cleared from admin UI" });
      setMessage(`Cleared ${hitId}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Clear failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminChrome
      title="Compliance"
      subtitle="Screening hits from /ops/screening-hits."
      active="/admin/ops/compliance"
    >
      {loading ? <LoadingBlock label="Loading hits…" /> : null}
      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      {!loading ? (
        <div className="list card">
          {hits.length === 0 ? <p className="muted">No open hits.</p> : null}
          {hits.map((h) => (
            <div key={h.id} className="li">
              <div className="grow">
                <div className="t">{h.listName}</div>
                <div className="s">
                  user {h.userId ?? "—"} · {new Date(h.createdAt).toLocaleString()}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={busy}
                onClick={() => void clear(h.id)}
              >
                Clear
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </AdminChrome>
  );
}
