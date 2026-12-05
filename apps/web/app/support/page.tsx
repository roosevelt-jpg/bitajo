"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function SupportPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [tickets, setTickets] = useState<
    Array<{ id: string; subject: string; status: string; createdAt: string }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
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
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Support"
          subtitle="In-app tickets reach Bitajo ops — never send KYC over social DMs."
          country={country}
        />

        {ticketId ? (
          <div className="panel stack">
            <SuccessMark label="Ticket opened" />
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              {ticketId}
            </p>
          </div>
        ) : (
          <form className="panel stack" onSubmit={(e) => void onSubmit(e)}>
            <div className="field">
              <label htmlFor="subject">Subject</label>
              <input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                minLength={3}
              />
            </div>
            <div className="field">
              <label htmlFor="body">Details</label>
              <textarea
                id="body"
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                minLength={10}
              />
            </div>
            <button className="btn btn-block" type="submit">
              Submit ticket
            </button>
          </form>
        )}

        {tickets.length > 0 ? (
          <div className="panel stack">
            <strong>Your tickets</strong>
            {tickets.map((t) => (
              <div key={t.id} className="row">
                <span>{t.subject}</span>
                <span className="muted">
                  {t.status} · {new Date(t.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
