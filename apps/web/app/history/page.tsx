"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { EmptyState, LoadingBlock, StatusMessage } from "@/components/ui";

type Item = {
  type: string;
  id: string;
  assetCode: string;
  amountMinor: string;
  status: string;
  createdAt: string;
  pair?: string;
};

export default function HistoryPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Item | null>(null);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    void api
      .history(userId)
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <AppShell country={country} title="Transactions">
      <div className="pagettl">
        <div>
          <h1>Transactions</h1>
          <p>Ledger-backed receipts for deposits, payouts, and converts.</p>
        </div>
      </div>

      {loading ? <LoadingBlock label="Loading activity…" /> : null}

      {!loading && items.length === 0 ? (
        <EmptyState
          title="No activity yet"
          detail="Fund your wallet or convert to see immutable receipt IDs here."
        />
      ) : null}

      {!loading && items.length > 0 ? (
        <div className="card">
          <div className="list">
            {items.map((item) => (
              <button
                key={`${item.type}-${item.id}`}
                type="button"
                className="li"
                onClick={() => setSelected(item)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  font: "inherit",
                  color: "inherit",
                  background: "transparent",
                  border: 0,
                  cursor: "pointer",
                }}
              >
                <span className="avatar">{item.type.slice(0, 2).toUpperCase()}</span>
                <div className="grow">
                  <div className="t" style={{ textTransform: "capitalize" }}>
                    {item.type}
                    {item.pair ? ` · ${item.pair}` : ""} · {item.assetCode}
                  </div>
                  <div className="s">{new Date(item.createdAt).toLocaleString()}</div>
                </div>
                <div className="r">
                  <b className="num">
                    {formatMinor(item.amountMinor, item.assetCode)} {item.assetCode}
                  </b>
                  <div className="s">{item.status}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {selected ? (
        <div className="stub" role="dialog" aria-label="Receipt detail">
          <div className="top">
            <span className="stamp">✓</span>
            <h3>Receipt</h3>
            <p className="muted">{selected.type}</p>
          </div>
          <div className="perf" />
          <div className="bot stackv">
            <div className="kv">
              <div>
                <span>ID</span>
                <b>
                  <code>{selected.id}</code>
                </b>
              </div>
              <div>
                <span>Amount</span>
                <b className="num">
                  {formatMinor(selected.amountMinor, selected.assetCode)} {selected.assetCode}
                </b>
              </div>
              <div>
                <span>Status</span>
                <b>{selected.status}</b>
              </div>
            </div>
            <button className="btn btn-ghost btn-block" type="button" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        </div>
      ) : null}

      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
