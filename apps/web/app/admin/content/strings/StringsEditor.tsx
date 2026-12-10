"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";

type Row = {
  key: string;
  value: string;
  defaultValue: string;
  description?: string;
  overridden: boolean;
};

export function StringsEditor() {
  const { can } = useCmsMe();
  const canEdit = can("edit_draft");
  const [items, setItems] = useState<Row[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<"all" | "auth" | "kyc" | "app" | "mobile">("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await cmsFetch("/api/cms/strings");
      const data = (await res.json()) as { items?: Row[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed");
      const rows = data.items ?? [];
      setItems(rows);
      const d: Record<string, string> = {};
      for (const r of rows) d[r.key] = r.value;
      setDraft(d);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      if (group !== "all" && !r.key.startsWith(`${group}.`)) return false;
      if (!q) return true;
      const hay = `${r.key} ${r.value} ${r.description ?? ""}`.toLowerCase();
      return hay.includes(q.toLowerCase());
    });
  }, [items, q, group]);

  async function save() {
    setBusy(true);
    setToast(null);
    try {
      const res = await cmsFetch("/api/cms/strings", {
        method: "PUT",
        body: JSON.stringify({ overrides: draft }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setToast("UI strings saved");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function resetKey(key: string) {
    setBusy(true);
    try {
      const res = await cmsFetch("/api/cms/strings", {
        method: "PUT",
        body: JSON.stringify({ resetKey: key }),
      });
      if (!res.ok) throw new Error("Reset failed");
      setToast(`Reset ${key}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="pagettl">
        <div>
          <h1>UI strings</h1>
          <p>Auth, KYC and app copy served by <code>t()</code>. Overrides apply on next navigation.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !canEdit}
          onClick={() => void save()}
        >
          Save
        </button>
      </div>

      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      <div className="row" style={{ flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search keys…"
          style={{ maxWidth: 280 }}
        />
        <div className="seg">
          {(
            [
              ["all", "All"],
              ["auth", "Auth"],
              ["kyc", "KYC"],
              ["app", "App"],
              ["mobile", "Mobile"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={group === id ? "on" : undefined}
              onClick={() => setGroup(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? <p className="muted">Loading…</p> : null}

      {!loading ? (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Key</th>
                <th>Value</th>
                <th>Default</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.key}>
                  <td>
                    <code>{r.key}</code>
                    {r.description ? <div className="small muted">{r.description}</div> : null}
                    {r.overridden ? <span className="pill brand">Edited</span> : null}
                  </td>
                  <td>
                    <input
                      value={draft[r.key] ?? ""}
                      onChange={(e) => setDraft({ ...draft, [r.key]: e.target.value })}
                      style={{ minWidth: 220 }}
                    />
                  </td>
                  <td className="muted small">{r.defaultValue}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      disabled={busy || !canEdit || !r.overridden}
                      onClick={() => void resetKey(r.key)}
                    >
                      Reset
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
