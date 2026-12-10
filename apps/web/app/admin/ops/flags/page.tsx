"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";

type Flag = { key: string; enabled: boolean; defaultOff: boolean };

export default function AdminFlagsPage() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.opsFlags();
      setFlags(r.items);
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

  async function toggle(flag: Flag) {
    setBusy(true);
    try {
      const res = await api.opsSetFlag({ key: flag.key, enabled: !flag.enabled });
      setMessage(`${res.key} → ${res.enabled ? "on" : "off"}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminChrome
      title="Feature flags"
      subtitle="Product and corridor flags from /ops/flags."
      active="/admin/ops/flags"
    >
      {loading ? <LoadingBlock label="Loading flags…" /> : null}
      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      {!loading ? (
        <div className="list card">
          {flags.map((f) => (
            <div key={f.key} className="li">
              <div className="grow">
                <div className="t">{f.key}</div>
                <div className="s">default {f.defaultOff ? "off" : "on"}</div>
              </div>
              <span className={`pill${f.enabled ? " up" : ""}`}>{f.enabled ? "On" : "Off"}</span>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                disabled={busy}
                onClick={() => void toggle(f)}
              >
                Toggle
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </AdminChrome>
  );
}
