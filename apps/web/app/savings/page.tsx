"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";

type Plan = {
  id: string;
  assetCode: string;
  amountMinor: string;
  interval: string;
  status: string;
  nextRunAt: string;
};

export default function SavingsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [asset, setAsset] = useState<"USD" | "BTC">("USD");
  const [amount, setAmount] = useState("10");
  const [interval, setInterval] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const data = await api.listSavingsPlans(userId);
      setPlans(data.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load plans");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    void refresh();
  }, [refresh]);

  async function create() {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const scale = asset === "BTC" ? 1e8 : 100;
      await api.createSavingsPlan({
        userId,
        assetCode: asset,
        amountMinor: String(Math.round(Number(amount) * scale)),
        interval,
        label: `${interval} ${asset}`,
      });
      setMessage("Savings plan created");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function run(planId: string) {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    try {
      const res = await api.runSavings({
        userId,
        planId,
        idempotencyKey: `sav-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      setMessage(
        `Run ${res.execution.status} · ${formatMinor(res.execution.amountMinor, res.execution.assetCode)} ${res.execution.assetCode}`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell country={country} title="Savings">
      <div className="pagettl">
        <div>
          <h1>Savings</h1>
          <p>Schedule USD or BTC locks into held savings.</p>
        </div>
      </div>
      <div className="panel2">
        <form
          className="card stackv"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <h3>New plan</h3>
          <label className="f">
            Asset
            <select value={asset} onChange={(e) => setAsset(e.target.value as "USD" | "BTC")}>
              <option value="USD">USD</option>
              <option value="BTC">BTC</option>
            </select>
          </label>
          <label className="f">
            Amount
            <input type="number" min={0} step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="f">
            Interval
            <select
              value={interval}
              onChange={(e) => setInterval(e.target.value as "daily" | "weekly" | "monthly")}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            Create plan
          </button>
        </form>
        <div className="stackv">
          {loading ? <LoadingBlock label="Loading plans…" /> : null}
          {!loading && plans.length === 0 ? <p className="muted">No savings plans yet.</p> : null}
          {plans.map((p) => (
            <div key={p.id} className="card stackv">
              <div className="row between">
                <strong>
                  {formatMinor(p.amountMinor, p.assetCode)} {p.assetCode}
                </strong>
                <span className="pill">{p.status}</span>
              </div>
              <p className="muted" style={{ margin: 0 }}>
                {p.interval} · next {new Date(p.nextRunAt).toLocaleString()}
              </p>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy || p.status !== "ACTIVE"}
                onClick={() => void run(p.id)}
              >
                Run now
              </button>
            </div>
          ))}
        </div>
      </div>
      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
