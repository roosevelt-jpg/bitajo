"use client";

import { useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import type { AiConfig, AiMode } from "@/lib/cms/ai-store";

export function AiAdminClient({
  initial,
  liveAvailable,
}: {
  initial: AiConfig;
  liveAvailable: boolean;
}) {
  const { can } = useCmsMe();
  const canEdit = can("edit_draft");
  const [config, setConfig] = useState(initial);
  const [live, setLive] = useState(liveAvailable);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await cmsFetch("/api/cms/ai", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = (await res.json()) as {
        config?: AiConfig;
        liveAvailable?: boolean;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Save failed");
      if (data.config) setConfig(data.config);
      if (typeof data.liveAvailable === "boolean") setLive(data.liveAvailable);
      setToast("AI settings saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stackv">
      <div className="row between">
        <div>
          <h1>Ask AI</h1>
          <p className="muted">
            Customer Help Q&amp;A, rate/gift suggestions, statements, and transaction monitoring.
            Mock mode works without secrets; live needs OPENAI_API_KEY in App Secrets.
          </p>
        </div>
        <button className="btn btn-primary" type="button" disabled={!canEdit || busy} onClick={() => void save()}>
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      <div className="card stackv" style={{ padding: 20 }}>
        <label className="f">
          Mode
          <select
            value={config.mode}
            disabled={!canEdit}
            onChange={(e) => setConfig((c) => ({ ...c, mode: e.target.value as AiMode }))}
          >
            <option value="mock">Mock (default — no external key)</option>
            <option value="live" disabled={!live}>
              Live OpenAI {live ? "" : "(key not configured)"}
            </option>
            <option value="off">Off</option>
          </select>
        </label>
        <label className="row" style={{ gap: 10 }}>
          <input
            type="checkbox"
            checked={config.monitorEnabled}
            disabled={!canEdit}
            onChange={(e) => setConfig((c) => ({ ...c, monitorEnabled: e.target.checked }))}
          />
          Transaction monitoring (detect / block suspicious activity)
        </label>
        <label className="row" style={{ gap: 10 }}>
          <input
            type="checkbox"
            checked={config.suggestRates}
            disabled={!canEdit}
            onChange={(e) => setConfig((c) => ({ ...c, suggestRates: e.target.checked }))}
          />
          Suggest best corridor rates
        </label>
        <label className="row" style={{ gap: 10 }}>
          <input
            type="checkbox"
            checked={config.suggestGiftCards}
            disabled={!canEdit}
            onChange={(e) => setConfig((c) => ({ ...c, suggestGiftCards: e.target.checked }))}
          />
          Suggest gift cards
        </label>
        <p className="small muted" style={{ margin: 0 }}>
          Live available: {live ? "yes" : "no"}. Declined OPS/CRON keys are unrelated — AI live only
          needs OPENAI_API_KEY when you choose to add it later.
        </p>
      </div>
    </div>
  );
}
