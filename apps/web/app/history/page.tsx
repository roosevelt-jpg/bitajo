"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { EmptyState, LoadingBlock, PageHeader, StatusMessage } from "@/components/ui";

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
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="History"
          subtitle="Ledger-backed receipts for deposits, payouts, and converts."
          country={country}
        />

        {loading ? <LoadingBlock label="Loading activity…" /> : null}

        {!loading && items.length === 0 ? (
          <EmptyState
            title="No activity yet"
            detail="Fund your wallet or convert to see immutable receipt IDs here."
          />
        ) : null}

        {!loading && items.length > 0 ? (
          <div className="stack" role="list">
            {items.map((item) => (
              <button
                key={`${item.type}-${item.id}`}
                type="button"
                className="panel"
                role="listitem"
                onClick={() => setSelected(item)}
                style={{
                  textAlign: "left",
                  color: "inherit",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "1rem",
                }}
              >
                <div>
                  <strong style={{ textTransform: "capitalize" }}>
                    {item.type}
                    {item.pair ? ` · ${item.pair}` : ""} · {item.assetCode}
                  </strong>
                  <div className="muted" style={{ fontSize: "0.85rem" }}>
                    {new Date(item.createdAt).toLocaleString()}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div>
                    {formatMinor(item.amountMinor, item.assetCode)} {item.assetCode}
                  </div>
                  <div className="muted" style={{ fontSize: "0.85rem" }}>
                    {item.status}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : null}

        {selected ? (
          <div className="panel stack" role="dialog" aria-label="Receipt detail">
            <strong>Receipt</strong>
            <div className="row">
              <span className="muted">ID</span>
              <code style={{ color: "var(--sand)" }}>{selected.id}</code>
            </div>
            <div className="row">
              <span className="muted">Type</span>
              <span>{selected.type}</span>
            </div>
            <div className="row">
              <span className="muted">Amount</span>
              <span>
                {formatMinor(selected.amountMinor, selected.assetCode)} {selected.assetCode}
              </span>
            </div>
            <div className="row">
              <span className="muted">Status</span>
              <span>{selected.status}</span>
            </div>
            <button className="btn btn-ghost" type="button" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        ) : null}

        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
