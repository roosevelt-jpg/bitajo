"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api, formatMinor } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Row = {
  id: string;
  last4: string;
  brand: string;
  status: string;
  currency: string;
  email: string;
  phone: string;
  countryCode: string;
  dailyLimitMinor: string;
  onlineEnabled: boolean;
  createdAt: string;
};

export default function AdminCardsPage() {
  const [items, setItems] = useState<Row[]>([]);
  const [kpis, setKpis] = useState({
    activeCards: 0,
    topUps7dCount: 0,
    topUps7dMinor: "0",
    issuerBalanceNote: "",
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    void api
      .opsCards()
      .then((r) => {
        setItems(r.items);
        setKpis(r.kpis);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleFreeze(row: Row) {
    setBusy(row.id);
    setToast(null);
    try {
      const freeze = row.status !== "FROZEN";
      const res = await api.opsFreezeCard(row.id, freeze);
      setToast(`•••• ${res.card.last4} → ${res.card.status}`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Freeze failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AdminChrome
      title="Cards"
      subtitle="Virtual USD cards issued through the card program adapter."
      active="/admin/ops/cards"
    >
      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {loading ? <LoadingBlock label="Loading cards…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <>
          <div className="grid4" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="kpi">
                <span className="l">Active cards</span>
                <span className="v">{kpis.activeCards.toLocaleString()}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="l">Top-ups (7d)</span>
                <span className="v">{kpis.topUps7dCount}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="l">Top-up volume (7d)</span>
                <span className="v">${formatMinor(kpis.topUps7dMinor, "USD")}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="l">Issuer balance</span>
                <span className="v" style={{ fontSize: 14 }}>
                  Partner
                </span>
              </div>
              <p className="small muted">{kpis.issuerBalanceNote}</p>
            </div>
          </div>

          <div className="tablewrap">
            <table className="stack">
              <thead>
                <tr>
                  <th>Card</th>
                  <th>User</th>
                  <th>Brand</th>
                  <th className="n">Daily limit</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id}>
                    <td data-l="Card">
                      <b>•••• {row.last4}</b>
                      <div className="small muted">{row.currency}</div>
                    </td>
                    <td data-l="User">
                      {row.email}
                      <div className="small muted">
                        {row.phone} · {row.countryCode}
                      </div>
                    </td>
                    <td data-l="Brand">{row.brand}</td>
                    <td className="n" data-l="Limit">
                      ${formatMinor(row.dailyLimitMinor, "USD")}
                    </td>
                    <td data-l="Status">
                      <span className="pill">{row.status}</span>
                    </td>
                    <td className="n" data-l="">
                      {row.status !== "CLOSED" ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          disabled={busy === row.id}
                          onClick={() => void toggleFreeze(row)}
                        >
                          {row.status === "FROZEN" ? "Unfreeze" : "Freeze"}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {items.length === 0 ? <p className="muted">No cards issued yet.</p> : null}
          </div>
        </>
      ) : null}
    </AdminChrome>
  );
}
