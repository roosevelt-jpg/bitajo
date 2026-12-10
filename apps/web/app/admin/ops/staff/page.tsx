"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Staff = {
  id: string;
  email: string;
  phone: string;
  staffRole: string | null;
  updatedAt: string;
};

type MatrixRow = {
  permission: string;
  VIEWER: boolean;
  ANALYST: boolean;
  ADMIN: boolean;
};

export default function AdminStaffPage() {
  const [items, setItems] = useState<Staff[]>([]);
  const [matrix, setMatrix] = useState<MatrixRow[]>([]);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<"VIEWER" | "ANALYST" | "ADMIN" | "NONE">("VIEWER");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    void api
      .opsStaff()
      .then((r) => {
        setItems(r.items);
        setMatrix(r.matrix);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function assign() {
    if (!userId.trim()) return;
    setBusy(true);
    setToast(null);
    try {
      const res = await api.opsSetStaffRole({ userId: userId.trim(), role });
      setToast(`${res.user.email} → ${res.user.staffRole ?? "NONE"}`);
      setUserId("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to set role");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminChrome
      title="Staff roles"
      subtitle="VIEWER / ANALYST / ADMIN matrix — assign via user id."
      active="/admin/ops/staff"
    >
      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {loading ? <LoadingBlock label="Loading staff…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <h3>Assign role</h3>
            <div className="row" style={{ flexWrap: "wrap", gap: 8, marginTop: 10 }}>
              <input
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="User id"
                style={{ maxWidth: 280 }}
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as typeof role)}
                style={{ width: "auto" }}
              >
                <option value="VIEWER">VIEWER</option>
                <option value="ANALYST">ANALYST</option>
                <option value="ADMIN">ADMIN</option>
                <option value="NONE">NONE (clear)</option>
              </select>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void assign()}>
                Save
              </button>
            </div>
          </div>

          <div className="tablewrap" style={{ marginBottom: 16 }}>
            <table className="stack">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr key={u.id}>
                    <td data-l="Email">
                      <b>{u.email}</b>
                      <div className="small muted mono">{u.id}</div>
                    </td>
                    <td data-l="Phone">{u.phone}</td>
                    <td data-l="Role">
                      <span className="pill brand">{u.staffRole}</span>
                    </td>
                    <td data-l="Updated" className="small muted">
                      {new Date(u.updatedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {items.length === 0 ? <p className="muted">No staff roles assigned yet.</p> : null}
          </div>

          <div className="card">
            <h3>Permission matrix</h3>
            <div className="tablewrap" style={{ marginTop: 10 }}>
              <table>
                <thead>
                  <tr>
                    <th>Permission</th>
                    <th>VIEWER</th>
                    <th>ANALYST</th>
                    <th>ADMIN</th>
                  </tr>
                </thead>
                <tbody>
                  {matrix.map((row) => (
                    <tr key={row.permission}>
                      <td>{row.permission}</td>
                      <td>{row.VIEWER ? "✓" : "—"}</td>
                      <td>{row.ANALYST ? "✓" : "—"}</td>
                      <td>{row.ADMIN ? "✓" : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </AdminChrome>
  );
}
