"use client";

import { useCallback, useEffect, useState } from "react";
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

const MACROS: Record<string, string> = {
  "": "",
  gift: "Thanks — your gift card trade is with a reviewer now. You'll be paid shortly.",
  network: "Deposits on the wrong network can't be recovered automatically. Reply with the tx hash.",
  kyc: "Please re-submit a clearer photo of your ID and a fresh selfie.",
};

export default function AdminTicketsPage() {
  const [tab, setTab] = useState<"all" | "OPEN" | "PENDING" | "RESOLVED" | "CLOSED">("OPEN");
  const [items, setItems] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);
  const [status, setStatus] = useState("OPEN");
  const [reply, setReply] = useState("");
  const [macro, setMacro] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [bodyPreview, setBodyPreview] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    void api
      .opsTickets(tab === "all" ? undefined : tab)
      .then((r) => {
        setItems(r.items);
        setSelected((prev) => {
          const next = r.items.find((i) => i.id === prev?.id) ?? r.items[0] ?? null;
          if (next) setStatus(next.status);
          return next;
        });
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  async function send() {
    if (!selected) return;
    setBusy(true);
    setToast(null);
    try {
      const res = await api.opsUpdateTicket(selected.id, {
        status: status as "OPEN" | "PENDING" | "RESOLVED" | "CLOSED",
        reply: reply.trim() || undefined,
      });
      setToast(`Updated · ${res.ticket.status}`);
      setBodyPreview(res.ticket.body);
      setReply("");
      setMacro("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminChrome
      title="Support tickets"
      subtitle="Open cases from the in-app support form."
      active="/admin/ops/tickets"
    >
      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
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
                    onClick={() => {
                      setSelected(row);
                      setStatus(row.status);
                      setBodyPreview(null);
                    }}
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
                <select
                  style={{ width: "auto", minHeight: 36, padding: "4px 10px" }}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="OPEN">Open</option>
                  <option value="PENDING">Waiting on user</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>
              <div className="small muted">
                {selected.phone} · {selected.countryCode} ·{" "}
                {new Date(selected.createdAt).toLocaleString()}
              </div>
              <div style={{ background: "var(--surface)", padding: "12px 14px", borderRadius: 14 }}>
                {selected.subject}
              </div>
              {bodyPreview ? (
                <pre
                  style={{
                    whiteSpace: "pre-wrap",
                    background: "var(--brand-soft)",
                    padding: 12,
                    borderRadius: 14,
                    fontSize: 13,
                    margin: 0,
                  }}
                >
                  {bodyPreview}
                </pre>
              ) : null}
              <textarea
                placeholder="Reply to user"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={4}
              />
              <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                <select
                  style={{ width: "auto" }}
                  value={macro}
                  onChange={(e) => {
                    setMacro(e.target.value);
                    const text = MACROS[e.target.value];
                    if (text) setReply(text);
                  }}
                >
                  <option value="">Insert macro…</option>
                  <option value="gift">Gift card in review</option>
                  <option value="network">Wrong network deposit</option>
                  <option value="kyc">KYC resubmit</option>
                </select>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => void send()}
                >
                  Send reply
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </AdminChrome>
  );
}