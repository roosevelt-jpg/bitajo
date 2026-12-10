"use client";

import { useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import type { PromoCode, PromoKind, PromosConfig } from "@/lib/cms/promos-store";

const KINDS: Array<{ value: PromoKind; label: string }> = [
  { value: "first_time_bonus", label: "First-time bonus" },
  { value: "transfer_fee_discount", label: "Transfer fee discount" },
  { value: "sell_fee_waive", label: "Sell fee waive" },
  { value: "card_fee_waive", label: "Card fee waive" },
  { value: "generic", label: "Generic" },
];

function blankCode(): PromoCode {
  const ends = new Date();
  ends.setMonth(ends.getMonth() + 2);
  return {
    id: `promo_${Date.now().toString(36)}`,
    code: "",
    kind: "generic",
    title: "",
    description: "",
    discountPct: 0,
    bonusUsd: 0,
    maxRedemptions: 1000,
    used: 0,
    firstTimeOnly: false,
    startsAt: new Date().toISOString().slice(0, 10),
    endsAt: ends.toISOString().slice(0, 10),
    status: "draft",
  };
}

export function PromosEditor({ initial }: { initial: PromosConfig }) {
  const { can } = useCmsMe();
  const canEdit = can("edit_draft");
  const [config, setConfig] = useState(initial);
  const [draft, setDraft] = useState<PromoCode>(blankCode());
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(next: PromosConfig) {
    setBusy(true);
    setToast(null);
    setError(null);
    try {
      const res = await cmsFetch("/api/cms/promos", {
        method: "PUT",
        body: JSON.stringify(next),
      });
      const data = (await res.json()) as { config?: PromosConfig; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      if (data.config) setConfig(data.config);
      setToast("Promos saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  function addCode() {
    if (!draft.code.trim()) {
      setError("Promo code is required");
      return;
    }
    const code = {
      ...draft,
      code: draft.code.trim().toUpperCase(),
      title: draft.title || draft.code.trim().toUpperCase(),
      status: draft.status === "draft" ? ("live" as const) : draft.status,
    };
    void save({ ...config, codes: [code, ...config.codes] });
    setDraft(blankCode());
  }

  return (
    <>
      <div className="pagettl">
        <div>
          <h1 className="gradient-text">Promos &amp; bonuses</h1>
          <p>First-time bonuses, transfer fee discounts, and redeemable promo codes.</p>
        </div>
        <button
          type="button"
          className="btn btn-gradient"
          disabled={busy || !canEdit}
          onClick={() => void save(config)}
        >
          Save promos
        </button>
      </div>

      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      <div className="grid2" style={{ marginBottom: 20 }}>
        <div className="card stackv">
          <h3>First-time users</h3>
          <label className="row between">
            <span>Enable welcome bonus</span>
            <input
              className="switch"
              type="checkbox"
              checked={config.firstTimeBonusEnabled}
              disabled={!canEdit}
              onChange={(e) =>
                setConfig((c) => ({ ...c, firstTimeBonusEnabled: e.target.checked }))
              }
            />
          </label>
          <label className="f">
            Bonus (USD)
            <input
              type="number"
              min="0"
              step="0.5"
              value={config.firstTimeBonusUsd}
              disabled={!canEdit}
              onChange={(e) =>
                setConfig((c) => ({ ...c, firstTimeBonusUsd: Number(e.target.value) || 0 }))
              }
            />
          </label>
        </div>
        <div className="card stackv">
          <h3>Transfer fees</h3>
          <label className="row between">
            <span>Enable default discount</span>
            <input
              className="switch"
              type="checkbox"
              checked={config.transferFeeDiscountEnabled}
              disabled={!canEdit}
              onChange={(e) =>
                setConfig((c) => ({ ...c, transferFeeDiscountEnabled: e.target.checked }))
              }
            />
          </label>
          <label className="f">
            Discount %
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={config.transferFeeDiscountPct}
              disabled={!canEdit}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  transferFeeDiscountPct: Number(e.target.value) || 0,
                }))
              }
            />
          </label>
        </div>
      </div>

      <div className="card stackv" style={{ marginBottom: 20 }}>
        <h3>Create promo code</h3>
        <div className="grid2">
          <label className="f">
            Code
            <input
              value={draft.code}
              disabled={!canEdit}
              onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value }))}
              placeholder="SEND50"
            />
          </label>
          <label className="f">
            Kind
            <select
              value={draft.kind}
              disabled={!canEdit}
              onChange={(e) => setDraft((d) => ({ ...d, kind: e.target.value as PromoKind }))}
            >
              {KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </label>
          <label className="f">
            Title
            <input
              value={draft.title}
              disabled={!canEdit}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
            />
          </label>
          <label className="f">
            Description
            <input
              value={draft.description}
              disabled={!canEdit}
              onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
            />
          </label>
          <label className="f">
            Discount %
            <input
              type="number"
              value={draft.discountPct}
              disabled={!canEdit}
              onChange={(e) => setDraft((d) => ({ ...d, discountPct: Number(e.target.value) || 0 }))}
            />
          </label>
          <label className="f">
            Bonus USD
            <input
              type="number"
              value={draft.bonusUsd}
              disabled={!canEdit}
              onChange={(e) => setDraft((d) => ({ ...d, bonusUsd: Number(e.target.value) || 0 }))}
            />
          </label>
          <label className="f">
            Cap
            <input
              type="number"
              value={draft.maxRedemptions}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((d) => ({ ...d, maxRedemptions: Number(e.target.value) || 0 }))
              }
            />
          </label>
          <label className="f">
            Ends
            <input
              type="date"
              value={draft.endsAt}
              disabled={!canEdit}
              onChange={(e) => setDraft((d) => ({ ...d, endsAt: e.target.value }))}
            />
          </label>
        </div>
        <label className="row between">
          <span>First-time users only</span>
          <input
            className="switch"
            type="checkbox"
            checked={draft.firstTimeOnly}
            disabled={!canEdit}
            onChange={(e) => setDraft((d) => ({ ...d, firstTimeOnly: e.target.checked }))}
          />
        </label>
        <button
          type="button"
          className="btn btn-primary"
          style={{ justifySelf: "start" }}
          disabled={busy || !canEdit}
          onClick={addCode}
        >
          Add code
        </button>
      </div>

      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Offer</th>
              <th className="n">Used</th>
              <th>Ends</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {config.codes.map((c) => (
              <tr key={c.id}>
                <td>
                  <b>{c.code}</b>
                  <div className="small muted">{c.kind.replaceAll("_", " ")}</div>
                </td>
                <td>
                  {c.title}
                  <div className="small muted">{c.description}</div>
                </td>
                <td className="n">
                  {c.used} / {c.maxRedemptions}
                </td>
                <td>{c.endsAt}</td>
                <td>
                  <span className={`pill ${c.status === "live" ? "up" : ""}`}>{c.status}</span>
                </td>
                <td className="n">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    disabled={!canEdit}
                    onClick={() =>
                      void save({
                        ...config,
                        codes: config.codes.map((row) =>
                          row.id === c.id
                            ? {
                                ...row,
                                status: row.status === "live" ? "ended" : "live",
                              }
                            : row,
                        ),
                      })
                    }
                  >
                    {c.status === "live" ? "End" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
