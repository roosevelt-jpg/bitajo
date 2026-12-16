"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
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
  const [country, setCountry] = useState<"NG" | "GH">("GH");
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
    setCountry(loadCountry() ?? "GH");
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
      <AppShell country={country} title="Ops">
        <LoadingBlock label="Checking staff access…" />
      </AppShell>
    );
  }

  return (
    <AppShell country={country} title="Ops">
      <section className="rise stack">
        <div className="pagettl">
          <div>
            <h1>Ops</h1>
            <p>Flags, fraud review, corridors, and recent activity.</p>
          </div>
        </div>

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
          <div className="panel stack">
            <strong>Snapshot</strong>
            <p className="muted" style={{ margin: 0 }}>
              Users {counts.users} · deposits {counts.creditedDeposits} · gift fraud queue{" "}
              {counts.giftCardFraudQueue} · orgs {counts.organizations}
            </p>
          </div>
        ) : null}

        <div className="panel stack">
          <strong>Travel Rule stub</strong>
          <button type="button" className="btn btn-ghost" onClick={() => void travelRuleDemo()}>
            Evaluate sample USDT transfer
          </button>
          {trNote ? <StatusMessage kind="info">{trNote}</StatusMessage> : null}
        </div>

        <div className="panel stack">
          <strong>Sanctions / PEP hits</strong>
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

        <div className="panel stack">
          <strong>Assign staff role</strong>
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
          <button type="button" className="btn" onClick={() => void assignStaff()}>
            Save role
          </button>
        </div>

        <div className="panel stack">
          <strong>Gift-card fraud queue</strong>
          {queue.length === 0 ? <p className="muted">Queue empty</p> : null}
          {queue.map((q) => (
            <div key={q.id} className="stack" style={{ gap: "0.35rem" }}>
              <div className="row">
                <span>
                  {q.brand} · risk {q.riskScore ?? "—"} · {q.countryCode}
                </span>
                <span className="muted">
                  {formatMinor(q.settlementMinor, q.settlementAsset)} {q.settlementAsset}
                </span>
              </div>
              <div className="row" style={{ gap: "0.5rem" }}>
                <button type="button" className="btn" onClick={() => void approve(q.id)}>
                  Approve
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => void reject(q.id)}>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="panel stack">
          <strong>Feature flags</strong>
          <div className="stack" style={{ gap: 0, maxHeight: 320, overflow: "auto" }}>
            {flags.map((f) => (
              <div
                key={f.key}
                className="row"
                style={{ padding: "0.55rem 0", borderBottom: "1px solid var(--border)" }}
              >
                <div>
                  <code style={{ color: "var(--sand)", fontSize: "0.85rem" }}>{f.key}</code>
                  {f.defaultOff ? (
                    <div className="muted" style={{ fontSize: "0.75rem" }}>
                      default off
                    </div>
                  ) : null}
                </div>
                <button type="button" className="btn btn-ghost" onClick={() => void toggle(f)}>
                  {f.enabled ? "On" : "Off"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="panel stack">
          <strong>Recent audit</strong>
          {audit.map((a) => (
            <div key={a.id} className="row" style={{ fontSize: "0.9rem" }}>
              <span>{a.action}</span>
              <span className="muted">{new Date(a.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>

        {message ? <SuccessMark label={message} /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </AppShell>
  );
}
