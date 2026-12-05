"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";

type Item = {
  type: string;
  id: string;
  assetCode: string;
  amountMinor: string;
  status: string;
  createdAt: string;
};

export default function HistoryPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);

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
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"));
  }, [router]);

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise" style={{ paddingBottom: "3rem" }}>
        <h1>History</h1>
        <p className="muted">Ledger-backed deposits, payouts, and converts.</p>
        {error ? <p style={{ color: "var(--danger)" }}>{error}</p> : null}
        {items.length === 0 ? (
          <div
            className="panel"
            style={{
              marginTop: "1rem",
              minHeight: 180,
              display: "grid",
              placeItems: "center",
              color: "var(--text-muted)",
            }}
          >
            No activity yet
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.75rem", marginTop: "1rem" }}>
            {items.map((item) => (
              <div
                key={`${item.type}-${item.id}`}
                className="panel"
                style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}
              >
                <div>
                  <strong>
                    {item.type} · {item.assetCode}
                  </strong>
                  <div className="muted" style={{ fontSize: "0.85rem" }}>
                    {item.id} · {new Date(item.createdAt).toLocaleString()}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div>{item.amountMinor}</div>
                  <div className="muted" style={{ fontSize: "0.85rem" }}>
                    {item.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
