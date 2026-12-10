"use client";

import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Row = {
  id: string;
  subject: string;
  status: string;
  countryCode: string;
  email: string;
  phone: string;
  createdAt: string;
  ageMinutes: number;
};

export default function AdminTicketsPage() {
  const [tab, setTab] = useState<"all" | "OPEN" | "PENDING" | "RESOLVED" | "CLOSED">("OPEN");
  const [items, setItems] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    void api
      .opsTickets(tab === "all" ? undefined : tab)
      .then((r) => {
        setItems(r.items);
        setSelected((prev) => r.items.find((i) => i.id === prev?.id) ?? r.items[0] ?? null);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <AdminChrome
      title="Support tickets"
      subtitle="Open cases from the in-app support form."
      active="/admin/ops/tickets"
    >
      <div className="seg">
        {(
          [
            ["OPEN", "Open"],
            ["PENDING", "Waiting"],
            ["RESOLVED", "Resolved"],
            ["CLOSED", "Closed"],
            ["all", "All"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "on" : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? <LoadingBlock label="Loading tickets…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <div className="panel2" style={{ marginTop: 12 }}>
          <div className="tablewrap">
            <table className="stack">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>User</th>
                  <th>Topic</th>
                  <th>Status</th>
                  <th>Age</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr
                    key={row.id}
                    style={selected?.id === row.id ? { background: "var(--brand-soft)" } : undefined}
                    onClick={() => setSelected(row)}
                  >
                    <td data-l="Ticket">
                      <b>{row.id.slice(0, 8)}</b>
                    </td>
                    <td data-l="User">{row.email}</td>
                    <td data-l="Topic">{row.subject}</td>
                    <td data-l="Status">
                      <span className="pill">{row.status}</span>
                    </td>
                    <td data-l="Age">{row.ageMinutes} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {items.length === 0 ? <p className="muted">No tickets.</p> : null}
          </div>

          {selected ? (
            <div className="card stackv">
              <div className="row between">
                <h3>
                  {selected.id.slice(0, 8)} · {selected.email}
                </h3>
                <span className="pill">{selected.status}</span>
              </div>
              <div className="small muted">
                {selected.phone} · {selected.countryCode} ·{" "}
                {new Date(selected.createdAt).toLocaleString()}
              </div>
              <div style={{ background: "var(--surface)", padding: "12px 14px", borderRadius: 14 }}>
                {selected.subject}
              </div>
              <p className="muted small">
                Reply macros and status updates ship with the agent desk — this view is read-only for
                now.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </AdminChrome>
  );
}
