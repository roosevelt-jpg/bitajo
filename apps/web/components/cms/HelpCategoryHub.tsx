"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";

type HelpItem = {
  iconKey: string;
  title: string;
  subtitle: string;
  slug?: string;
};

type ChatMsg = { id: string; from: "you" | "support"; text: string };

export function HelpCategoryHub({
  items,
  background,
}: {
  items: HelpItem[];
  background?: string;
}) {
  const [selected, setSelected] = useState<HelpItem | null>(items[0] ?? null);
  const [mode, setMode] = useState<"ticket" | "chat">("ticket");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState("");
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);

  const bandStyle =
    background === "surface"
      ? { background: "var(--surface)" }
      : background === "brand"
        ? { background: "var(--brand)", color: "#fff" }
        : undefined;

  const starter = useMemo(() => {
    if (!selected) return "How can we help?";
    return `I need help with ${selected.title.toLowerCase()}.`;
  }, [selected]);

  function openCategory(item: HelpItem) {
    setSelected(item);
    setMode("ticket");
    setTicketId(null);
    setError(null);
    setDetails("");
    setDraft("");
    setMsgs([
      {
        id: "welcome",
        from: "support",
        text: `You're chatting with BITAJO support about ${item.title}. Ask a question and we'll reply here.`,
      },
    ]);
    requestAnimationFrame(() => {
      document.getElementById("help-actions")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/help/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          category: selected.slug ?? selected.title,
          subject: selected.title,
          body: details,
        }),
      });
      const data = (await res.json()) as { ticket?: { id: string }; error?: string };
      if (!res.ok || !data.ticket) throw new Error(data.error || "Could not submit ticket");
      setTicketId(data.ticket.id);
      setDetails("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit ticket");
    } finally {
      setBusy(false);
    }
  }

  async function sendChat(text?: string) {
    const question = (text ?? draft).trim();
    if (!question || !selected) return;
    setDraft("");
    setMsgs((m) => [...m, { id: `u-${Date.now()}`, from: "you", text: question }]);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: `${selected.title}: ${question}`,
        }),
      });
      const data = (await res.json()) as { answer?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Chat failed");
      setMsgs((m) => [
        ...m,
        {
          id: `s-${Date.now()}`,
          from: "support",
          text: data.answer || "Support is reviewing that. You can also submit a ticket and we'll follow up by email.",
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="band" style={bandStyle}>
      <div className="wrap">
        <div className="grid3">
          {items.map((item) => {
            const active = selected?.title === item.title;
            return (
              <button
                type="button"
                className="hublink"
                key={item.slug ?? item.title}
                onClick={() => openCategory(item)}
                aria-pressed={active}
                style={{
                  width: "100%",
                  textAlign: "left",
                  font: "inherit",
                  cursor: "pointer",
                  borderColor: active ? "var(--brand)" : undefined,
                  background: active ? "var(--brand-soft)" : undefined,
                }}
              >
                <Icon name={item.iconKey} />
                <span>
                  <b>{item.title}</b>
                  <small>{item.subtitle}</small>
                </span>
              </button>
            );
          })}
        </div>

        {selected ? (
          <div id="help-actions" className="card stackv" style={{ marginTop: 28, padding: 22 }}>
            <div className="row between" style={{ gap: 12, flexWrap: "wrap" }}>
              <div>
                <h2 style={{ margin: 0 }}>{selected.title}</h2>
                <p className="muted" style={{ margin: "6px 0 0" }}>
                  Submit a support ticket or start a live chat about this topic.
                </p>
              </div>
              <div className="seg" role="group" aria-label="Help action">
                <button
                  type="button"
                  className={mode === "ticket" ? "on" : undefined}
                  onClick={() => setMode("ticket")}
                >
                  Submit ticket
                </button>
                <button
                  type="button"
                  className={mode === "chat" ? "on" : undefined}
                  onClick={() => setMode("chat")}
                >
                  Live chat
                </button>
              </div>
            </div>

            {mode === "ticket" ? (
              ticketId ? (
                <div className="card soft" style={{ padding: 16 }}>
                  <b>Ticket submitted</b>
                  <p className="muted" style={{ margin: "6px 0 0" }}>
                    Reference {ticketId}. We will reply to {email || "your email"}.
                  </p>
                  <button
                    className="btn btn-primary"
                    type="button"
                    style={{ marginTop: 12 }}
                    onClick={() => setTicketId(null)}
                  >
                    New ticket
                  </button>
                </div>
              ) : (
                <form className="stackv" onSubmit={(e) => void submitTicket(e)}>
                  <div className="grid2" style={{ gap: 12 }}>
                    <label className="f">
                      Full name
                      <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
                    </label>
                    <label className="f">
                      Email
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                  <label className="f">
                    Details
                    <textarea
                      rows={5}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      required
                      minLength={10}
                      placeholder={`Tell us what happened with ${selected.title.toLowerCase()}.`}
                    />
                  </label>
                  <button className="btn btn-primary" type="submit" disabled={busy}>
                    {busy ? "Sending…" : "Submit ticket"}
                  </button>
                </form>
              )
            ) : (
              <div className="stackv">
                <div className="card soft" style={{ padding: 14, display: "grid", gap: 10 }}>
                  {msgs.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        justifySelf: m.from === "you" ? "end" : "start",
                        maxWidth: "82%",
                        background: m.from === "you" ? "var(--brand)" : "var(--bg)",
                        color: m.from === "you" ? "#fff" : "inherit",
                        borderRadius: 16,
                        padding: "10px 12px",
                      }}
                    >
                      {m.text}
                    </div>
                  ))}
                </div>
                <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    disabled={busy}
                    onClick={() => void sendChat(starter)}
                  >
                    {starter}
                  </button>
                </div>
                <form
                  className="row"
                  style={{ gap: 8 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendChat();
                  }}
                >
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type a message"
                    aria-label="Live chat message"
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-primary" type="submit" disabled={busy || !draft.trim()}>
                    {busy ? "Sending…" : "Send"}
                  </button>
                </form>
              </div>
            )}
            {error ? (
              <p className="note" style={{ color: "var(--down)", margin: 0 }}>
                {error}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
