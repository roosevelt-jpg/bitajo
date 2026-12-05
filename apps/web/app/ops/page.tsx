"use client";

import { useCallback, useEffect, useState } from "react";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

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
  const [country, setCountry] = useState<"NG" | "GH">("NG");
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

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, fl, fq, au] = await Promise.all([
        api.opsDashboard(),
        api.opsFlags(),
        api.opsFraudQueue(),
        api.opsAudit(),
      ]);
      setCounts(dash.counts);
      setFlags(fl.items);
      setQueue(fq.items);
      setAudit(au.items.slice(0, 12));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ops load failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (typeof window !== "undefined") {
      setOpsKey(window.localStorage.getItem("bitajo_ops_key") ?? "");
    }
    void refresh();
  }, [refresh]);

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

  async function travelRuleDemo() {
    try {
      const res = await api.travelRuleEvaluate({
        transferId: `tx-${Date.now()}`,
        assetCode: "USDT",
        amountMinor: "1500000000",
        amountUsdMinor: "150000",
        originatorName: "Bitajo User NG",
        originatorAccountRef: "user-ng-1",
        beneficiaryName: "Counterparty",
        beneficiaryAccountRef: "ext-1",
      });
      setTrNote(`${res.message.status}: ${res.message.note} (flag ${res.enabled ? "on" : "off"})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Travel Rule failed");
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Ops"
          subtitle="Bitajo console — flags, fraud queue, corridors, Travel Rule stub."
          country={country}
        />

        <div className="panel stack">
          <strong>Staff ops key</strong>
          <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
            Required when API has OPS_API_KEY set. Stored only in this browser.
          </p>
          <input
            type="password"
            placeholder="x-ops-key"
            value={opsKey}
            onChange={(e) => {
              setOpsKey(e.target.value);
              window.localStorage.setItem("bitajo_ops_key", e.target.value);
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
    </main>
  );
}
