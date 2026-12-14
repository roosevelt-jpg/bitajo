"use client";

import { useState } from "react";
import { api, loadUserId } from "@/lib/api";

type AskResult = {
  mode: string;
  answer: string;
  citations: string[];
  suggestions: string[];
};

export function AskAiPanel({ compact = false }: { compact?: boolean }) {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AskResult | null>(null);

  async function ask(q?: string) {
    const text = (q ?? question).trim();
    if (!text) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      const data = (await res.json()) as AskResult & { error?: string };
      if (!res.ok) throw new Error(data.error || "Ask failed");
      setResult(data);
      setQuestion(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ask failed");
    } finally {
      setBusy(false);
    }
  }

  async function downloadStatement() {
    setBusy(true);
    setError(null);
    try {
      const userId = loadUserId();
      const history = userId ? await api.history(userId) : { items: [] };
      const res = await fetch("/api/ai/statement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userLabel: "Sawa customer",
          rows: history.items.map((item) => ({
            at: item.createdAt,
            type: item.type,
            asset: item.assetCode,
            amount: item.amountMinor,
            memo: item.status,
          })),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Statement failed");
      }
      const html = await res.text();
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sawa-statement-${new Date().toISOString().slice(0, 10)}.html`;
      a.click();
      const win = window.open(url, "_blank", "noopener,noreferrer");
      if (win) win.focus();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Statement failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`card stackv${compact ? "" : ""}`} style={{ padding: compact ? 16 : 22 }}>
      <div className="row between" style={{ gap: 12 }}>
        <div>
          <h3 style={{ margin: 0 }}>Ask Sawa AI</h3>
          <p className="muted small" style={{ margin: "6px 0 0" }}>
            Answers from the Sawa FAQ, rates, gift cards, and your account activity.
          </p>
        </div>
        <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => void downloadStatement()}>
          Statement PDF
        </button>
      </div>
      <label className="f">
        Your question
        <textarea
          rows={compact ? 2 : 3}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. What's the best corridor rate today?"
        />
      </label>
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button className="btn btn-primary" type="button" disabled={busy} onClick={() => void ask()}>
          {busy ? "Thinking…" : "Ask"}
        </button>
        {(result?.suggestions?.length
          ? result.suggestions
          : ["Best rates today", "Best gift cards", "How do withdrawals work?"]
        ).map((s) => (
          <button
            key={s}
            type="button"
            className="btn btn-sm btn-ghost"
            disabled={busy}
            onClick={() => void ask(s)}
          >
            {s}
          </button>
        ))}
      </div>
      {error ? <p className="note" style={{ color: "var(--down)" }}>{error}</p> : null}
      {result ? (
        <div className="card soft" style={{ padding: 14 }}>
          <div className="small muted" style={{ marginBottom: 8 }}>
            Mode: {result.mode}
          </div>
          <div style={{ whiteSpace: "pre-wrap" }}>{result.answer}</div>
          {result.citations?.length ? (
            <p className="small muted" style={{ marginTop: 10 }}>
              Sources: {result.citations.join(" · ")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
