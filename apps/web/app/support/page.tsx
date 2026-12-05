"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { loadUserId } from "@/lib/api";
import { PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function SupportPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCountry(loadCountry() ?? "NG");
    if (!loadUserId()) router.replace("/login");
  }, [router]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (subject.trim().length < 3 || body.trim().length < 10) {
      setError("Please add a short subject and a bit more detail.");
      return;
    }
    const id = `sup_${Date.now().toString(36)}`;
    const payload = {
      id,
      userId: loadUserId(),
      country,
      subject,
      body,
      createdAt: new Date().toISOString(),
    };
    const existing = JSON.parse(window.localStorage.getItem("bitajo_support_tickets") ?? "[]");
    existing.unshift(payload);
    window.localStorage.setItem("bitajo_support_tickets", JSON.stringify(existing.slice(0, 20)));
    setTicketId(id);
    setSubject("");
    setBody("");
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Support"
          subtitle="In-app ticket shell. We never collect KYC or codes over social DMs."
          country={country}
        />

        {ticketId ? (
          <div className="panel stack">
            <SuccessMark label="Ticket received" />
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              Reference <code style={{ color: "var(--sand)" }}>{ticketId}</code>
            </p>
            <button className="btn btn-ghost btn-block" type="button" onClick={() => setTicketId(null)}>
              Open another ticket
            </button>
          </div>
        ) : (
          <form className="panel stack" onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="subject">Subject</label>
              <input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="body">How can we help?</label>
              <textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
              />
            </div>
            {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
            <button className="btn btn-block" type="submit">
              Submit ticket
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
