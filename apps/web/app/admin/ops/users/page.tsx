"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type UserRow = {
  id: string;
  email: string;
  phone: string;
  countryCode: string;
  kycTier: string;
  staffRole: string | null;
  totpEnabled: boolean;
  createdAt: string;
};

export default function AdminUsersPage() {
  const [q, setQ] = useState("");
  const [tier, setTier] = useState("");
  const [items, setItems] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load(nextQ = q, nextTier = tier) {
    setLoading(true);
    try {
      const res = await api.opsUsers({
        q: nextQ || undefined,
        tier: nextTier || undefined,
      });
      setItems(res.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AdminChrome
      title="Users"
      subtitle="Search accounts by email, phone, or id."
      active="/admin/ops/users"
    >
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name, email, phone, id"
          style={{ maxWidth: 320 }}
        />
        <select value={tier} onChange={(e) => setTier(e.target.value)} style={{ width: "auto" }}>
          <option value="">All tiers</option>
          <option value="L0">L0</option>
          <option value="L1">L1</option>
          <option value="L2">L2</option>
        </select>
        <button className="btn btn-primary btn-sm" type="submit">
          Search
        </button>
      </form>

      {loading ? <LoadingBlock label="Loading users…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <div className="tablewrap">
          <table className="stack">
            <thead>
              <tr>
                <th>User</th>
                <th>Tier</th>
                <th>Country</th>
                <th>2FA</th>
                <th>Joined</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((u) => (
                <tr key={u.id}>
                  <td data-l="User">
                    <b>{u.email}</b>
                    <div className="small muted">
                      {u.phone}
                      {u.staffRole ? ` · staff ${u.staffRole}` : ""}
                    </div>
                  </td>
                  <td data-l="Tier">
                    <span className="pill">{u.kycTier}</span>
                  </td>
                  <td data-l="Country">{u.countryCode}</td>
                  <td data-l="2FA">{u.totpEnabled ? "On" : "Off"}</td>
                  <td data-l="Joined">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="n" data-l="">
                    <Link className="btn btn-sm btn-primary" href={`/admin/ops/users/${u.id}`}>
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 ? <p className="muted">No users matched.</p> : null}
        </div>
      ) : null}
    </AdminChrome>
  );
}
