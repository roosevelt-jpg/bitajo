"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";

type Sub = {
  id: string;
  merchantName: string;
  category: string | null;
  assetCode: string;
  amountMinor: string;
  interval: string;
  status: string;
  nextChargeAt: string | null;
  autoPay: boolean;
  note: string | null;
};

export default function SubscriptionsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [items, setItems] = useState<Sub[]>([]);
  const [merchantName, setMerchantName] = useState("");
  const [category, setCategory] = useState("streaming");
  const [amount, setAmount] = useState("9.99");
  const [assetCode, setAssetCode] = useState("USD");
  const [interval, setInterval] = useState<"weekly" | "monthly">("monthly");
  const [autoPay, setAutoPay] = useState(false);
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
      const data = await api.listSubscriptions(userId);
      setItems(data.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subscriptions");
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
      const scale = assetCode === "BTC" ? 1e8 : assetCode === "USDT" || assetCode === "USDC" ? 1e6 : 100;
      await api.createSubscription({
        userId,
        merchantName,
        category,
        assetCode,
        amountMinor: String(Math.round(Number(amount) * scale)),
        interval,
        autoPay,
      });
      setMessage("Subscription tracked");
      setMerchantName("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(id: string, status: "ACTIVE" | "PAUSED" | "CANCELLED") {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    try {
      await api.setSubscriptionStatus(userId, id, status);
      setMessage(`Subscription ${status.toLowerCase()}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  const monthlyTotal = items
    .filter((s) => s.status === "ACTIVE")
    .reduce((sum, s) => {
      const n = Number(s.amountMinor);
      const monthly =
        s.interval === "daily" ? n * 30 : s.interval === "weekly" ? n * 4 : n;
      return sum + monthly;
    }, 0);

  return (
    <AppShell country={country} title="Subscriptions">
      <div className="pagettl">
        <div>
          <h1>Subscriptions</h1>
          <p>Track recurring bills and cancel anything you no longer need.</p>
        </div>
      </div>

      {!loading && items.some((s) => s.status === "ACTIVE") ? (
        <div className="card soft">
          <p className="muted" style={{ margin: 0 }}>
            Active monthly run-rate (approx)
          </p>
          <strong style={{ fontSize: 22 }}>
            {formatMinor(String(Math.round(monthlyTotal)), "USD")} mixed assets
          </strong>
        </div>
      ) : null}

      <div className="panel2">
        <form
          className="card stackv"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <h3>Add subscription</h3>
          <label className="f">
            Merchant
            <input
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              placeholder="Netflix, DSTV, Gym…"
              required
            />
          </label>
          <label className="f">
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="streaming">Streaming</option>
              <option value="utilities">Utilities</option>
              <option value="software">Software</option>
              <option value="fitness">Fitness</option>
              <option value="other">Other</option>
            </select>
          </label>
          <div className="grid2" style={{ gap: 12 }}>
            <label className="f">
              Amount
              <input
                type="number"
                min={0}
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
            <label className="f">
              Asset
              <select value={assetCode} onChange={(e) => setAssetCode(e.target.value)}>
                <option value="USD">USD</option>
                <option value="GHS">GHS</option>
                <option value="NGN">NGN</option>
                <option value="USDT">USDT</option>
              </select>
            </label>
          </div>
          <label className="f">
            Cadence
            <select
              value={interval}
              onChange={(e) => setInterval(e.target.value as "weekly" | "monthly")}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
          <label className="row" style={{ gap: 8, alignItems: "center" }}>
            <input type="checkbox" checked={autoPay} onChange={(e) => setAutoPay(e.target.checked)} />
            Remind me / mark for auto-pay (coming soon for card debit)
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy || !merchantName.trim()}>
            Track subscription
          </button>
        </form>

        <div className="stackv">
          {loading ? <LoadingBlock label="Loading…" /> : null}
          {!loading && items.length === 0 ? (
            <p className="muted">No subscriptions tracked yet.</p>
          ) : null}
          {items.map((s) => (
            <div key={s.id} className="card stackv">
              <div className="row between">
                <strong>{s.merchantName}</strong>
                <span className="pill">{s.status}</span>
              </div>
              <p className="muted" style={{ margin: 0 }}>
                {formatMinor(s.amountMinor, s.assetCode)} {s.assetCode} · {s.interval}
                {s.category ? ` · ${s.category}` : ""}
                {s.autoPay ? " · auto-pay on" : ""}
              </p>
              {s.nextChargeAt ? (
                <p className="small muted" style={{ margin: 0 }}>
                  Next {new Date(s.nextChargeAt).toLocaleDateString()}
                </p>
              ) : null}
              <div className="row">
                {s.status === "ACTIVE" ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={() => void setStatus(s.id, "PAUSED")}
                  >
                    Pause
                  </button>
                ) : null}
                {s.status === "PAUSED" ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={() => void setStatus(s.id, "ACTIVE")}
                  >
                    Resume
                  </button>
                ) : null}
                {s.status !== "CANCELLED" ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={() => void setStatus(s.id, "CANCELLED")}
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
