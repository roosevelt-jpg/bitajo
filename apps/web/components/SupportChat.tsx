"use client";

import Link from "next/link";
import { useState } from "react";
import { api, loadUserId } from "@/lib/api";

type Msg = { id: string; from: "me" | "ai"; text: string };

export function SupportChat({ compact = false }: { compact?: boolean }) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [actions, setActions] = useState<Array<{ label: string; href: string }>>([]);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      id: "hello",
      from: "ai",
      text: "Ask about balances, transfers, cards, rates, or anything in the Sawa FAQ. I can open the next step, or send this to a person.",
    },
  ]);

  async function ask(text: string) {
    const question = text.trim();
    const userId = loadUserId();
    if (!question || !userId) return;
    setBusy(true);
    setError(null);
    setMsgs((current) => [...current, { id: `me-${Date.now()}`, from: "me", text: question }]);
    setDraft("");
    try {
      const result = await api.assistantAsk({ userId, question });
      setMsgs((current) => [...current, { id: `ai-${Date.now()}`, from: "ai", text: result.answer }]);
      setActions(result.actions);
      if (result.escalateSuggested && /(human|person|someone|agent)/i.test(question)) {
        await escalate(question);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "The assistant could not answer");
    } finally {
      setBusy(false);
    }
  }

  async function escalate(question?: string) {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const transcript = msgs.map((msg) => `${msg.from === "me" ? "You" : "Sawa"}: ${msg.text}`).join("\n");
      const res = await api.assistantEscalate({
        userId,
        question: question || draft || "Please have a person review this conversation",
        transcript,
      });
      setTicketId(res.ticket.id);
      setMsgs((current) => [
        ...current,
        { id: `esc-${Date.now()}`, from: "ai", text: "A person has this conversation and will reply on your support ticket." },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach a person");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card stackv" style={{ gap: 8 }}>
      <div className="row between">
        <strong>Sawa assistant</strong>
        <button className="btn btn-sm btn-ghost" type="button" disabled={busy} onClick={() => void escalate()}>
          Talk to a person
        </button>
      </div>
      <div className="stackv" style={{ gap: 6, maxHeight: compact ? 220 : 360, overflow: "auto" }}>
        {msgs.map((msg) => (
          <p
            key={msg.id}
            style={{
              margin: 0,
              alignSelf: msg.from === "me" ? "end" : "start",
              background: msg.from === "me" ? "var(--brand)" : "var(--surface)",
              color: msg.from === "me" ? "#fff" : "inherit",
              borderRadius: 12,
              padding: "8px 10px",
              fontSize: 13,
              whiteSpace: "pre-wrap",
              maxWidth: "92%",
            }}
          >
            {msg.text}
          </p>
        ))}
      </div>
      {actions.length ? (
        <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
          {actions.map((action) => (
            <Link key={action.href} href={action.href} className="btn btn-sm btn-ghost">
              {action.label}
            </Link>
          ))}
        </div>
      ) : null}
      <form
        className="row"
        style={{ gap: 6 }}
        onSubmit={(event) => {
          event.preventDefault();
          void ask(draft);
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask a question"
          aria-label="Ask the Sawa assistant"
          style={{ flex: 1 }}
        />
        <button className="btn btn-primary" type="submit" disabled={busy || draft.trim().length < 2}>
          {busy ? "…" : "Send"}
        </button>
      </form>
      {ticketId ? <p className="small muted" style={{ margin: 0 }}>Ticket {ticketId}</p> : null}
      {error ? <p className="small" style={{ margin: 0, color: "var(--down)" }}>{error}</p> : null}
    </div>
  );
}
