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
  label?: string | null;
  goalTargetMinor?: string | null;
};

export default function SavingsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [asset, setAsset] = useState<"USD" | "BTC">("USD");
  const [amount, setAmount] = useState("10");
  const [goal, setGoal] = useState("500");
  const [label, setLabel] = useState("Travel pot");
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
      setError(err instanceof Error ? err.message : "Failed to load pots");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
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
        label: label.trim() || `${interval} ${asset}`,
        goalTargetMinor: goal.trim()
          ? String(Math.round(Number(goal) * scale))
          : undefined,
      });
      setMessage("Pot created with auto-save");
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
        `Saved ${formatMinor(res.execution.amountMinor, res.execution.assetCode)} ${res.execution.assetCode}`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell country={country} title="Pots">
      <div className="pagettl">
        <div>
          <h1>Pots</h1>
          <p>Goal vaults with automatic top-ups — like a personal savings plan with a target.</p>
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
          <h3>New pot</h3>
          <label className="f">
            Name
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Emergency fund" />
          </label>
          <label className="f">
            Asset
            <select value={asset} onChange={(e) => setAsset(e.target.value as "USD" | "BTC")}>
              <option value="USD">USD</option>
              <option value="BTC">BTC</option>
            </select>
          </label>
          <label className="f">
            Auto-save amount
            <input type="number" min={0} step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="f">
            Goal target
            <input type="number" min={0} step="any" value={goal} onChange={(e) => setGoal(e.target.value)} />
            <span className="hint">Optional. Track progress toward this balance.</span>
          </label>
          <label className="f">
            Cadence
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
            Create pot
          </button>
        </form>
        <div className="stackv">
          {loading ? <LoadingBlock label="Loading pots…" /> : null}
          {!loading && plans.length === 0 ? <p className="muted">No pots yet — create one to start auto-saving.</p> : null}
          {plans.map((p) => {
            const goalMinor = p.goalTargetMinor ? Number(p.goalTargetMinor) : 0;
            const stepMinor = Number(p.amountMinor);
            const progress =
              goalMinor > 0 ? Math.min(100, Math.round((stepMinor / goalMinor) * 100)) : null;
            return (
              <div key={p.id} className="card stackv">
                <div className="row between">
                  <strong>{p.label || `${p.interval} ${p.assetCode}`}</strong>
                  <span className="pill">{p.status}</span>
                </div>
                <p className="muted" style={{ margin: 0 }}>
                  Auto-saves {formatMinor(p.amountMinor, p.assetCode)} {p.assetCode} · {p.interval}
                </p>
                {p.goalTargetMinor ? (
                  <div className="stackv" style={{ gap: 6 }}>
                    <div className="row between">
                      <span className="small muted">Goal</span>
                      <span className="small">
                        {formatMinor(p.goalTargetMinor, p.assetCode)} {p.assetCode}
                      </span>
                    </div>
                    <div
                      style={{
                        height: 8,
                        borderRadius: 999,
                        background: "var(--border, #e5e5e5)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${progress ?? 0}%`,
                          height: "100%",
                          background: "var(--brand)",
                        }}
                      />
                    </div>
                    <span className="small muted">
                      Each auto-save is ~{progress ?? 0}% of your goal
                    </span>
                  </div>
                ) : null}
                <p className="muted" style={{ margin: 0 }}>
                  Next {new Date(p.nextRunAt).toLocaleString()}
                </p>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy || p.status !== "ACTIVE"}
                  onClick={() => void run(p.id)}
                >
                  Save now
                </button>
              </div>
            );
          })}
        </div>
      </div>
      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
