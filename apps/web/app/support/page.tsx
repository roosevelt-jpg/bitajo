"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { StatusMessage, SuccessMark } from "@/components/ui";
import { SupportChat } from "@/components/SupportChat";

export default function SupportPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [tickets, setTickets] = useState<
    Array<{ id: string; subject: string; status: string; createdAt: string }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    void api
      .listSupportTickets(userId)
      .then((r) => setTickets(r.items))
      .catch(() => undefined);
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const userId = loadUserId();
    if (!userId) return;
    try {
      const res = await api.createSupportTicket({ userId, subject, body });
      setTicketId(res.ticket.id);
      setSubject("");
      setBody("");
      const list = await api.listSupportTickets(userId);
      setTickets(list.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create ticket");
    }
  }

  return (
    <AppShell country={country} title="Support">
      <div className="flow">
        <h1 style={{ fontSize: 28 }}>Support</h1>
        <p className="muted">The assistant answers from the Sawa FAQ and your account. Ask for a person when you need one.</p>
        <SupportChat />
        {ticketId ? (
          <div className="stub">
            <div className="top">
              <span className="stamp">✓</span>
              <SuccessMark label="Ticket submitted" />
              <p className="muted">{ticketId}</p>
            </div>
            <div className="perf" />
            <div className="bot">
              <button className="btn btn-primary btn-block" type="button" onClick={() => setTicketId(null)}>
                New ticket
              </button>
            </div>
          </div>
        ) : (
          <form className="stackv" onSubmit={(e) => void onSubmit(e)}>
            <label className="f">
              Subject
              <input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                minLength={3}
              />
            </label>
            <label className="f">
              Details
              <textarea
                id="body"
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                minLength={10}
              />
            </label>
            <button className="btn btn-primary btn-block" type="submit">
              Submit ticket
            </button>
          </form>
        )}
        {tickets.length > 0 ? (
          <div className="card">
            <h3>Your tickets</h3>
            <div className="list" style={{ marginTop: 6 }}>
              {tickets.map((t) => (
                <div key={t.id} className="li">
                  <div className="grow">
                    <div className="t">{t.subject}</div>
                    <div className="s">{new Date(t.createdAt).toLocaleString()}</div>
                  </div>
                  <span className="pill">{t.status}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </div>
    </AppShell>
  );
}
