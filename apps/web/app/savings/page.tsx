"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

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
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Auto savings"
          subtitle="Schedule USD or BTC locks into held savings."
          country={country}
        />

        <div className="panel stack">
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Asset</span>
            <select value={asset} onChange={(e) => setAsset(e.target.value as "USD" | "BTC")}>
              <option value="USD">USD</option>
              <option value="BTC">BTC</option>
            </select>
          </label>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Amount</span>
            <input type="number" min={0} step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Interval</span>
            <select
              value={interval}
              onChange={(e) => setInterval(e.target.value as "daily" | "weekly" | "monthly")}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
          <button type="button" className="btn" disabled={busy} onClick={() => void create()}>
            Create plan
          </button>
        </div>

        {loading ? <LoadingBlock label="Loading plans…" /> : null}

        {!loading && plans.length === 0 ? (
          <p className="muted">No savings plans yet.</p>
        ) : null}

        {plans.map((p) => (
          <div key={p.id} className="panel stack">
            <div className="row">
              <strong>
                {formatMinor(p.amountMinor, p.assetCode)} {p.assetCode}
              </strong>
              <span className="badge">{p.status}</span>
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

        {message ? <SuccessMark label={message} /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
