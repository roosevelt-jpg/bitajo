"use client";

import { useMemo, useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import {
  applyBuySpread,
  applySellSpread,
  defaultRatesDisplay,
  type AssetMarkup,
  type FxControl,
  type PricingConfig,
  type RatesDisplayConfig,
} from "@/lib/cms/pricing-types";

function pct(n: number) {
  return Number.isFinite(n) ? n : 0;
}

function money(n: number, digits = 2) {
  return n.toLocaleString("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: Math.min(2, digits),
  });
}

export function PricingEditor({ initial }: { initial: PricingConfig }) {
  const { can } = useCmsMe();
  const canEdit = can("edit_draft");
  const [config, setConfig] = useState<PricingConfig>(() => ({
    ...initial,
    display: initial.display ?? defaultRatesDisplay(),
  }));
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function patchDisplay(patch: Partial<RatesDisplayConfig>) {
    setConfig((c) => ({
      ...c,
      display: {
        ...(c.display ?? defaultRatesDisplay()),
        ...patch,
        currencyLabels: {
          ...(c.display ?? defaultRatesDisplay()).currencyLabels,
          ...(patch.currencyLabels ?? {}),
        },
        currencySymbols: {
          ...(c.display ?? defaultRatesDisplay()).currencySymbols,
          ...(patch.currencySymbols ?? {}),
        },
        extraFxPerUsd: {
          ...(c.display ?? defaultRatesDisplay()).extraFxPerUsd,
          ...(patch.extraFxPerUsd ?? {}),
        },
      },
    }));
  }

  const preview = useMemo(() => {
    const mid = config.fx.usdNgnMid;
    return {
      usdBuy: applyBuySpread(mid, config.fx.usdNgnBuyMarkupPct),
      usdSell: applySellSpread(mid, config.fx.usdNgnSellMarkupPct),
      spread: applyBuySpread(mid, config.fx.usdNgnBuyMarkupPct) - applySellSpread(mid, config.fx.usdNgnSellMarkupPct),
    };
  }, [config.fx]);

  function patchFx(patch: Partial<FxControl>) {
    setConfig((c) => ({ ...c, fx: { ...c.fx, ...patch } }));
  }

  function patchAsset(idx: number, patch: Partial<AssetMarkup>) {
    setConfig((c) => {
      const assets = c.assets.map((row, i) => (i === idx ? { ...row, ...patch } : row));
      return { ...c, assets };
    });
  }

  async function save() {
    setBusy(true);
    setToast(null);
    setError(null);
    try {
      const res = await cmsFetch("/api/cms/pricing", {
        method: "PUT",
        body: JSON.stringify({
          defaultBuySpreadPct: config.defaultBuySpreadPct,
          defaultSellSpreadPct: config.defaultSellSpreadPct,
          fx: config.fx,
          assets: config.assets,
          display: config.display,
        }),
      });
      const data = (await res.json()) as { config?: PricingConfig; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      if (data.config) {
        setConfig({
          ...data.config,
          display: data.config.display ?? defaultRatesDisplay(),
        });
      }
      setToast("Pricing, FX & display saved — live site picks this up within ~45s");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="pagettl">
        <div>
          <h1 className="gradient-text">Pricing & FX</h1>
          <p>
            Markups, FX, and which corridors/assets the public site shows — nothing is hardcoded in
            the UI; change it here or in page sections.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-gradient"
          disabled={busy || !canEdit}
          onClick={() => void save()}
        >
          {busy ? "Saving…" : "Save pricing"}
        </button>
      </div>

      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      <div className="grid2" style={{ marginBottom: 20 }}>
        <div className="card stackv pricing-hero-card">
          <div className="row between">
            <h3>USD / NGN preview</h3>
            <span className={`pill ${config.fx.mode === "live" ? "up" : "brand"}`}>
              {config.fx.mode === "live" ? "Live mid" : "Manual mid"}
            </span>
          </div>
          <div className="pricing-preview">
            <div>
              <div className="small muted">We sell USD at</div>
              <div className="big num rate-flash">₦{money(preview.usdBuy)}</div>
            </div>
            <div>
              <div className="small muted">We buy USD at</div>
              <div className="big num rate-flash">₦{money(preview.usdSell)}</div>
            </div>
            <div>
              <div className="small muted">Gross spread / $</div>
              <div className="big num gradient-text">₦{money(preview.spread)}</div>
            </div>
          </div>
          <p className="note" style={{ margin: 0 }}>
            Updated {config.updatedAt ? new Date(config.updatedAt).toLocaleString() : "—"}
          </p>
        </div>

        <div className="card stackv">
          <h3>Defaults</h3>
          <div className="grid2">
            <label className="f">
              Default buy spread %
              <input
                type="number"
                step="0.1"
                min="0"
                value={config.defaultBuySpreadPct}
                disabled={!canEdit}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, defaultBuySpreadPct: pct(Number(e.target.value)) }))
                }
              />
              <span className="hint">Added when customer buys crypto from you</span>
            </label>
            <label className="f">
              Default sell spread %
              <input
                type="number"
                step="0.1"
                min="0"
                value={config.defaultSellSpreadPct}
                disabled={!canEdit}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, defaultSellSpreadPct: pct(Number(e.target.value)) }))
                }
              />
              <span className="hint">Taken when customer sells crypto to you</span>
            </label>
          </div>
        </div>
      </div>

      <div className="card stackv" style={{ marginBottom: 20 }}>
        <h3>Public display (corridors & calculator)</h3>
        <p className="small muted" style={{ marginTop: 0 }}>
          Controls the ticker pairs, rates-table toggles, symbols, and calculator defaults site-wide.
          Page CMS sections can still override per-block lists.
        </p>
        <div className="grid2">
          <label className="f">
            Quote currencies (comma-separated)
            <input
              value={(config.display?.quoteCurrencies ?? []).join(", ")}
              disabled={!canEdit}
              onChange={(e) =>
                patchDisplay({
                  quoteCurrencies: e.target.value
                    .split(",")
                    .map((s) => s.trim().toUpperCase())
                    .filter(Boolean),
                })
              }
              placeholder="GHS, NGN"
            />
          </label>
          <label className="f">
            Default quote
            <select
              value={config.display?.defaultQuote ?? "GHS"}
              disabled={!canEdit}
              onChange={(e) => patchDisplay({ defaultQuote: e.target.value })}
            >
              {(config.display?.quoteCurrencies ?? ["GHS", "NGN"]).map((c) => (
                <option key={c} value={c}>
                  {config.display?.currencyLabels?.[c] ?? c}
                </option>
              ))}
            </select>
          </label>
          <label className="f">
            Ticker assets
            <input
              value={(config.display?.tickerAssets ?? []).join(", ")}
              disabled={!canEdit}
              onChange={(e) =>
                patchDisplay({
                  tickerAssets: e.target.value
                    .split(",")
                    .map((s) => s.trim().toUpperCase())
                    .filter(Boolean),
                })
              }
            />
          </label>
          <label className="f">
            Calculator default amount
            <input
              value={config.display?.calculatorDefaultAmount ?? "500"}
              disabled={!canEdit}
              onChange={(e) => patchDisplay({ calculatorDefaultAmount: e.target.value })}
            />
          </label>
          <label className="f">
            Calculator from assets
            <input
              value={(config.display?.calculatorFromAssets ?? []).join(", ")}
              disabled={!canEdit}
              onChange={(e) =>
                patchDisplay({
                  calculatorFromAssets: e.target.value
                    .split(",")
                    .map((s) => s.trim().toUpperCase())
                    .filter(Boolean),
                })
              }
            />
          </label>
          <label className="f">
            Calculator to currencies
            <input
              value={(config.display?.calculatorToCurrencies ?? []).join(", ")}
              disabled={!canEdit}
              onChange={(e) =>
                patchDisplay({
                  calculatorToCurrencies: e.target.value
                    .split(",")
                    .map((s) => s.trim().toUpperCase())
                    .filter(Boolean),
                })
              }
            />
          </label>
          <label className="f">
            Currency labels (JSON)
            <textarea
              rows={3}
              value={JSON.stringify(config.display?.currencyLabels ?? {}, null, 0)}
              disabled={!canEdit}
              onChange={(e) => {
                try {
                  patchDisplay({
                    currencyLabels: JSON.parse(e.target.value) as Record<string, string>,
                  });
                } catch {
                  /* keep typing */
                }
              }}
            />
          </label>
          <label className="f">
            Currency symbols (JSON)
            <textarea
              rows={3}
              value={JSON.stringify(config.display?.currencySymbols ?? {}, null, 0)}
              disabled={!canEdit}
              onChange={(e) => {
                try {
                  patchDisplay({
                    currencySymbols: JSON.parse(e.target.value) as Record<string, string>,
                  });
                } catch {
                  /* keep typing */
                }
              }}
            />
          </label>
          <label className="f">
            Extra FX per USD (JSON, e.g. KES)
            <textarea
              rows={2}
              value={JSON.stringify(config.display?.extraFxPerUsd ?? {}, null, 0)}
              disabled={!canEdit}
              onChange={(e) => {
                try {
                  patchDisplay({
                    extraFxPerUsd: JSON.parse(e.target.value) as Record<string, number>,
                  });
                } catch {
                  /* keep typing */
                }
              }}
            />
          </label>
        </div>
      </div>

      <div className="card stackv" style={{ marginBottom: 20 }}>
        <div className="row between">
          <h3>FX control</h3>
          <div className="seg" role="group" aria-label="FX mode">
            <button
              type="button"
              className={config.fx.mode === "live" ? "on" : undefined}
              disabled={!canEdit}
              onClick={() => patchFx({ mode: "live" })}
            >
              Live mid
            </button>
            <button
              type="button"
              className={config.fx.mode === "manual" ? "on" : undefined}
              disabled={!canEdit}
              onClick={() => patchFx({ mode: "manual" })}
            >
              Manual mid
            </button>
          </div>
        </div>
        <div className="grid2">
          <label className="f">
            USD/NGN mid
            <input
              type="number"
              step="0.01"
              min="1"
              value={config.fx.usdNgnMid}
              disabled={!canEdit || config.fx.mode === "live"}
              onChange={(e) => patchFx({ usdNgnMid: pct(Number(e.target.value)) })}
            />
          </label>
          <label className="f">
            USD/GHS mid
            <input
              type="number"
              step="0.01"
              min="0.1"
              value={config.fx.usdGhsMid}
              disabled={!canEdit || config.fx.mode === "live"}
              onChange={(e) => patchFx({ usdGhsMid: pct(Number(e.target.value)) })}
            />
          </label>
          <label className="f">
            USD/NGN buy markup %
            <input
              type="number"
              step="0.1"
              min="0"
              value={config.fx.usdNgnBuyMarkupPct}
              disabled={!canEdit}
              onChange={(e) => patchFx({ usdNgnBuyMarkupPct: pct(Number(e.target.value)) })}
            />
          </label>
          <label className="f">
            USD/NGN sell markup %
            <input
              type="number"
              step="0.1"
              min="0"
              value={config.fx.usdNgnSellMarkupPct}
              disabled={!canEdit}
              onChange={(e) => patchFx({ usdNgnSellMarkupPct: pct(Number(e.target.value)) })}
            />
          </label>
          <label className="f">
            USD/GHS buy markup %
            <input
              type="number"
              step="0.1"
              min="0"
              value={config.fx.usdGhsBuyMarkupPct}
              disabled={!canEdit}
              onChange={(e) => patchFx({ usdGhsBuyMarkupPct: pct(Number(e.target.value)) })}
            />
          </label>
          <label className="f">
            USD/GHS sell markup %
            <input
              type="number"
              step="0.1"
              min="0"
              value={config.fx.usdGhsSellMarkupPct}
              disabled={!canEdit}
              onChange={(e) => patchFx({ usdGhsSellMarkupPct: pct(Number(e.target.value)) })}
            />
          </label>
        </div>
      </div>

      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Asset</th>
              <th className="n">Buy spread %</th>
              <th className="n">Sell spread %</th>
              <th className="n">On rates</th>
            </tr>
          </thead>
          <tbody>
            {config.assets.map((row, idx) => (
              <tr key={row.symbol}>
                <td>
                  <b>{row.symbol}</b>
                </td>
                <td className="n">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    style={{ maxWidth: 110, marginLeft: "auto" }}
                    value={row.buySpreadPct}
                    disabled={!canEdit}
                    onChange={(e) => patchAsset(idx, { buySpreadPct: pct(Number(e.target.value)) })}
                  />
                </td>
                <td className="n">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    style={{ maxWidth: 110, marginLeft: "auto" }}
                    value={row.sellSpreadPct}
                    disabled={!canEdit}
                    onChange={(e) => patchAsset(idx, { sellSpreadPct: pct(Number(e.target.value)) })}
                  />
                </td>
                <td className="n">
                  <input
                    className="switch"
                    type="checkbox"
                    checked={row.enabled}
                    disabled={!canEdit}
                    onChange={(e) => patchAsset(idx, { enabled: e.target.checked })}
                    aria-label={`${row.symbol} enabled`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
