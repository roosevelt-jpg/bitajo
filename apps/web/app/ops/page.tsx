"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { readOpsStaffKey, writeOpsStaffKey } from "@/lib/cms/ops-key";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";

type Flag = { key: string; enabled: boolean; defaultOff: boolean };
type QueueItem = {
  id: string;
  brand: string;
  riskScore: number | null;
  countryCode: string;
  settlementAsset: string;
  settlementMinor: string;
};

export default function OpsPage() {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [counts, setCounts] = useState<{
    users: number;
    creditedDeposits: number;
    giftCardFraudQueue: number;
    organizations: number;
  } | null>(null);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [audit, setAudit] = useState<Array<{ id: string; action: string; createdAt: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trNote, setTrNote] = useState<string | null>(null);
  const [opsKey, setOpsKey] = useState("");
  const [opsRole, setOpsRole] = useState<string | null>(null);
  const [hits, setHits] = useState<
    Array<{ id: string; listName: string; userId: string | null; createdAt: string }>
  >([]);
  const [staffUserId, setStaffUserId] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState<"VIEWER" | "ANALYST" | "ADMIN" | "NONE">(
    "ADMIN",
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, fl, fq, au, me, sc] = await Promise.all([
        api.opsDashboard(),
        api.opsFlags(),
        api.opsFraudQueue(),
        api.opsAudit(),
        api.opsMe(),
        api.opsScreeningHits(),
      ]);
      setCounts(dash.counts);
      setFlags(fl.items);
      setQueue(fq.items);
      setAudit(au.items.slice(0, 12));
      setOpsRole(me.role);
      setHits(sc.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ops load failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOpsKey(readOpsStaffKey());
    }
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    void (async () => {
      try {
        const profile = await api.profile(userId);
        if (profile.staffRole) {
          setAllowed(true);
          void refresh();
          return;
        }
      } catch {
        /* still try ops key */
      }
      if (readOpsStaffKey()) {
        try {
          const me = await api.opsMe();
          if (me.role) {
            setAllowed(true);
            void refresh();
            return;
          }
        } catch {
          /* show key form below */
        }
      }
      // Stay on /ops so the staff key can be entered; do not bounce home.
      setAllowed(true);
    })();
  }, [refresh, router]);

  async function toggle(flag: Flag) {
    setError(null);
    try {
      const res = await api.opsSetFlag({ key: flag.key, enabled: !flag.enabled });
      setMessage(`${res.key} → ${res.enabled ? "on" : "off"}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Flag update failed");
    }
  }

  async function approve(id: string) {
    try {
      const res = await api.giftCardApprove(id);
      setMessage(`Gift card ${res.order.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approve failed");
    }
  }

  async function reject(id: string) {
    try {
      const res = await api.giftCardReject(id);
      setMessage(`Gift card ${res.order.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reject failed");
    }
  }

  async function clearHit(id: string) {
    try {
      await api.opsClearScreeningHit({ hitId: id, note: "Cleared from ops console" });
      setMessage(`Screening hit ${id} cleared`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Clear failed");
    }
  }

  async function assignStaff() {
    try {
      const res = await api.opsSetStaffRole({
        ...(staffUserId.trim() ? { userId: staffUserId.trim() } : {}),
        ...(staffEmail.trim() ? { email: staffEmail.trim() } : {}),
        role: staffRole,
      });
      setMessage(`${res.user.email} → ${res.user.staffRole ?? "NONE"}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Staff role update failed");
    }
  }

  async function travelRuleDemo() {
    try {
      const res = await api.travelRuleEvaluate({
        transferId: `tx-${Date.now()}`,
        assetCode: "USDT",
        amountMinor: "1500000000",
        amountUsdMinor: "150000",
        originatorName: "Sawa User NG",
        originatorAccountRef: "user-ng-1",
        beneficiaryName: "Counterparty",
        beneficiaryAccountRef: "ext-1",
      });
      setTrNote(`${res.message.status}: ${res.message.note} (flag ${res.enabled ? "on" : "off"})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Travel Rule failed");
    }
  }

  if (!allowed) {
    return (
      <AdminChrome title="Live console" subtitle="Checking staff access…" active="/ops">
        <LoadingBlock label="Checking staff access…" />
      </AdminChrome>
    );
  }

  return (
    <AdminChrome
      title="Live console"
      subtitle="Flags, fraud review, corridors, and recent staff activity."
      active="/ops"
    >
      <div className="card stackv">
        <h3>Staff auth</h3>
        <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
          Staff sign in with a staff key or a staff account. Current role: {opsRole ?? "—"}.
        </p>
        <input
          type="password"
          placeholder="x-ops-key"
          value={opsKey}
          onChange={(e) => {
            setOpsKey(e.target.value);
            writeOpsStaffKey(e.target.value);
          }}
        />
        <button type="button" className="btn btn-ghost" onClick={() => void refresh()}>
          Reload with key
        </button>
      </div>

      {loading ? <LoadingBlock label="Loading ops…" /> : null}

      {counts ? (
        <div className="card stackv">
          <h3>Snapshot</h3>
          <p className="muted" style={{ margin: 0 }}>
            Users {counts.users} · deposits {counts.creditedDeposits} · gift fraud queue{" "}
            {counts.giftCardFraudQueue} · orgs {counts.organizations}
          </p>
        </div>
      ) : null}

      <div className="card stackv">
        <h3>Travel Rule stub</h3>
        <button type="button" className="btn btn-ghost" onClick={() => void travelRuleDemo()}>
          Evaluate sample USDT transfer
        </button>
        {trNote ? <StatusMessage kind="info">{trNote}</StatusMessage> : null}
      </div>

      <div className="card stackv">
        <h3>Sanctions / PEP hits</h3>
        {hits.length === 0 ? <p className="muted">No open hits</p> : null}
        {hits.map((h) => (
          <div key={h.id} className="row">
            <span>
              {h.listName} · {h.userId ?? "—"}
            </span>
            <button type="button" className="btn btn-ghost" onClick={() => void clearHit(h.id)}>
              Clear
            </button>
          </div>
        ))}
      </div>

      <div className="card stackv">
        <h3>Assign staff role</h3>
        <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
          Only an admin can change a staff role.
        </p>
        <input
          placeholder="user id or leave blank and use email below"
          value={staffUserId}
          onChange={(e) => setStaffUserId(e.target.value)}
        />
        <input
          placeholder="staff email (e.g. you@company.com)"
          value={staffEmail}
          onChange={(e) => setStaffEmail(e.target.value)}
        />
        <select
          value={staffRole}
          onChange={(e) =>
            setStaffRole(e.target.value as "VIEWER" | "ANALYST" | "ADMIN" | "NONE")
          }
        >
          <option value="VIEWER">VIEWER</option>
          <option value="ANALYST">ANALYST</option>
          <option value="ADMIN">ADMIN</option>
          <option value="NONE">NONE</option>
        </select>
        <button type="button" className="btn btn-primary" onClick={() => void assignStaff()}>
          Save role
        </button>
      </div>

      <div className="card stackv">
        <h3>Gift-card fraud queue</h3>
        {queue.length === 0 ? <p className="muted">Queue empty</p> : null}
        {queue.map((q) => (
          <div key={q.id} className="stackv" style={{ gap: 6 }}>
            <div className="row between">
              <span>
                {q.brand} · risk {q.riskScore ?? "—"} · {q.countryCode}
              </span>
              <span className="muted">
                {formatMinor(q.settlementMinor, q.settlementAsset)} {q.settlementAsset}
              </span>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void approve(q.id)}>
                Approve
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void reject(q.id)}>
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="card stackv">
        <h3>Feature flags</h3>
        <div className="stackv" style={{ gap: 0, maxHeight: 320, overflow: "auto" }}>
          {flags.map((f) => (
            <div
              key={f.key}
              className="row between"
              style={{ padding: "10px 0", borderBottom: "1px solid #eef0f6" }}
            >
              <div>
                <code style={{ fontSize: "0.85rem" }}>{f.key}</code>
                {f.defaultOff ? (
                  <div className="muted" style={{ fontSize: "0.75rem" }}>
                    default off
                  </div>
                ) : null}
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void toggle(f)}>
                {f.enabled ? "On" : "Off"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card stackv">
        <h3>Recent audit</h3>
        {audit.map((a) => (
          <div key={a.id} className="row between" style={{ fontSize: "0.9rem" }}>
            <span>{a.action}</span>
            <span className="muted">{new Date(a.createdAt).toLocaleString()}</span>
          </div>
        ))}
      </div>

      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AdminChrome>
  );
}
