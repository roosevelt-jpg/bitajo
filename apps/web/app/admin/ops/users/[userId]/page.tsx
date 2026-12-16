"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

export default function AdminUserDetailPage() {
  const params = useParams<{ userId: string }>();
  const userId = params.userId;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [newPhone, setNewPhone] = useState("");
  const [verifyNote, setVerifyNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [user, setUser] = useState<Awaited<ReturnType<typeof api.opsUser>>["user"] | null>(null);

  useEffect(() => {
    if (!userId) return;
    void api
      .opsUser(userId)
      .then((r) => setUser(r.user))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, [userId]);

  async function changePhone() {
    if (!userId) return;
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const updated = await api.opsChangePhone(userId, newPhone.trim(), verifyNote.trim());
      setUser((prev) => (prev ? { ...prev, phone: updated.phone } : prev));
      setNote(`Phone updated to ${updated.phone}`);
      setNewPhone("");
      setVerifyNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Phone change failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminChrome
      title={user?.email ?? "User"}
      subtitle={user ? `${user.phone} · ${user.countryCode} · ${user.id}` : "Loading detail…"}
      active="/admin/ops/users"
    >
      <Link href="/admin/ops/users" className="backlink">
        ← Users
      </Link>

      {loading ? <LoadingBlock label="Loading user…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {user ? (
        <div className="stackv">
          <div className="grid4">
            <div className="card">
              <div className="kpi">
                <span className="l">KYC</span>
                <span className="v">{user.kycTier}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="l">2FA</span>
                <span className="v">{user.totpEnabled ? "On" : "Off"}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="l">Cross-hold</span>
                <span className="v">{user.crossHoldEnabled ? "On" : "Off"}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="l">Staff</span>
                <span className="v">{user.staffRole ?? "—"}</span>
              </div>
            </div>
          </div>

          <div className="card soft stackv" style={{ gap: 10 }}>
            <h3>Change phone (admin)</h3>
            <p className="muted" style={{ margin: 0 }}>
              Customer phones are locked after registration. Only change after identity verification.
            </p>
            <label className="f">
              New E.164 phone
              <input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+233…" />
            </label>
            <label className="f">
              Verification note
              <input
                value={verifyNote}
                onChange={(e) => setVerifyNote(e.target.value)}
                placeholder="Ticket / ID check reference"
              />
            </label>
            <button
              className="btn btn-primary"
              type="button"
              disabled={busy || newPhone.length < 8 || verifyNote.length < 8}
              onClick={() => void changePhone()}
            >
              Update phone
            </button>
            {note ? <StatusMessage kind="ok">{note}</StatusMessage> : null}
          </div>

          <div className="card">
            <h3>Balances</h3>
            <div className="tablewrap" style={{ marginTop: 10 }}>
              <table>
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th className="n">Available</th>
                    <th className="n">Held</th>
                  </tr>
                </thead>
                <tbody>
                  {user.wallets.map((w) => (
                    <tr key={w.assetCode}>
                      <td>{w.assetCode}</td>
                      <td className="n">
                        {formatMinor(w.availableMinor, w.assetCode)}
                      </td>
                      <td className="n">{formatMinor(w.heldMinor, w.assetCode)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {user.wallets.length === 0 ? <p className="muted">No wallets.</p> : null}
            </div>
          </div>

          <div className="card">
            <h3>KYC cases</h3>
            <div className="list" style={{ marginTop: 8 }}>
              {user.kycCases.map((c) => (
                <div key={c.id} className="li">
                  <div className="grow">
                    <div className="t">
                      {c.tierTarget} · {c.status}
                    </div>
                    <div className="s">{new Date(c.createdAt).toLocaleString()}</div>
                  </div>
                  <Link className="btn btn-sm btn-ghost" href={`/admin/ops/kyc/${c.id}`}>
                    Review
                  </Link>
                </div>
              ))}
              {user.kycCases.length === 0 ? <p className="muted">No KYC cases.</p> : null}
            </div>
          </div>
        </div>
      ) : null}
    </AdminChrome>
  );
}
