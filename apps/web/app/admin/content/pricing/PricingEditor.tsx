"use client";

import { useMemo, useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import { CountryFlag } from "@/components/ui/CountryFlag";
import {
  applyBuySpread,
  applySellSpread,
  blankCorridor,
  defaultCorridors,
  defaultRatesDisplay,
  type AssetMarkup,
  type Corridor,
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
    corridors: initial.corridors?.length ? initial.corridors : defaultCorridors(),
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
      },
    }));
  }

  function patchCorridor(idx: number, patch: Partial<Corridor>) {
    setConfig((c) => {
      const corridors = c.corridors.map((row, i) => {
        if (i !== idx) return row;
        const nextCode =
          patch.code != null ? String(patch.code).toUpperCase() : row.code;
        const nextVs =
          patch.coingeckoVs != null
            ? String(patch.coingeckoVs).toLowerCase()
            : patch.code != null &&
                (!row.coingeckoVs || row.coingeckoVs === row.code.toLowerCase())
              ? String(patch.code).toLowerCase()
              : row.coingeckoVs;
        return {
          ...row,
          ...patch,
          code: nextCode,
          coingeckoVs: nextVs,
        };
      });
      return { ...c, corridors };
    });
  }

  function patchAsset(idx: number, patch: Partial<AssetMarkup>) {
    setConfig((c) => {
      const assets = c.assets.map((row, i) => (i === idx ? { ...row, ...patch } : row));
      return { ...c, assets };
    });
  }

  const enabled = useMemo(
    () => (config.corridors ?? []).filter((c) => c.enabled && c.code),
    [config.corridors],
  );

  const preview = useMemo(() => {
    const primary = enabled[0];
    if (!primary) return null;
    return {
      code: primary.code,
      symbol: primary.symbol,
      buy: applyBuySpread(primary.usdMid, primary.buyMarkupPct),
      sell: applySellSpread(primary.usdMid, primary.sellMarkupPct),
      spread:
        applyBuySpread(primary.usdMid, primary.buyMarkupPct) -
        applySellSpread(primary.usdMid, primary.sellMarkupPct),
      label: primary.label,
    };
  }, [enabled]);

  async function save() {
    setBusy(true);
    setToast(null);
    setError(null);
    try {
      const corridors = (config.corridors ?? [])
        .map((c) => ({
          ...c,
          code: c.code.trim().toUpperCase(),
          coingeckoVs: (c.coingeckoVs || c.code).trim().toLowerCase(),
        }))
        .filter((c) => c.code);
      if (corridors.filter((c) => c.enabled).length === 0) {
        throw new Error("Enable at least one corridor");
      }
      const res = await cmsFetch("/api/cms/pricing", {
        method: "PUT",
        body: JSON.stringify({
          defaultBuySpreadPct: config.defaultBuySpreadPct,
          defaultSellSpreadPct: config.defaultSellSpreadPct,
          corridors,
          assets: config.assets,
          display: {
            ...config.display,
            defaultQuote: config.display.defaultQuote || corridors.find((c) => c.enabled)?.code,
          },
        }),
      });
      const data = (await res.json()) as { config?: PricingConfig; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      if (data.config) {
        setConfig({
          ...data.config,
          corridors: data.config.corridors?.length
            ? data.config.corridors
            : defaultCorridors(),
          display: data.config.display ?? defaultRatesDisplay(),
        });
      }
      setToast("Corridors & pricing saved — live site updates within ~45s");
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
          <h1 className="gradient-text">Pricing &amp; corridors</h1>
          <p>
            Add or switch any country corridor anytime (not just Ghana / Nigeria). Enable what you
            serve today; grow the list as you expand.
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
            <h3>Active corridors</h3>
            <span className="pill brand">{enabled.length} live</span>
          </div>
          {preview ? (
            <div className="pricing-preview">
              <div>
                <div className="small muted">We sell USD ({preview.code})</div>
                <div className="big num rate-flash">
                  {preview.symbol}
                  {money(preview.buy)}
                </div>
              </div>
              <div>
                <div className="small muted">We buy USD ({preview.code})</div>
                <div className="big num rate-flash">
                  {preview.symbol}
                  {money(preview.sell)}
                </div>
              </div>
              <div>
                <div className="small muted">Spread / $</div>
                <div className="big num gradient-text">
                  {preview.symbol}
                  {money(preview.spread)}
                </div>
              </div>
            </div>
          ) : (
            <p className="muted">Enable a corridor to preview spreads.</p>
          )}
          <p className="note" style={{ margin: 0 }}>
            Updated {config.updatedAt ? new Date(config.updatedAt).toLocaleString() : "—"}
          </p>
        </div>

        <div className="card stackv">
          <h3>Site defaults</h3>
          <label className="f">
            Default quote corridor
            <select
              value={config.display?.defaultQuote ?? enabled[0]?.code ?? ""}
              disabled={!canEdit}
              onChange={(e) => patchDisplay({ defaultQuote: e.target.value })}
            >
              {enabled.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.country} — {c.label}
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
            Extra receive currencies (e.g. USD)
            <input
              value={(config.display?.calculatorExtraTo ?? ["USD"]).join(", ")}
              disabled={!canEdit}
              onChange={(e) =>
                patchDisplay({
                  calculatorExtraTo: e.target.value
                    .split(",")
                    .map((s) => s.trim().toUpperCase())
                    .filter(Boolean),
                })
              }
            />
          </label>
          <label className="f">
            Default convert amount
            <input
              value={config.display?.calculatorDefaultAmount ?? "500"}
              disabled={!canEdit}
              onChange={(e) => patchDisplay({ calculatorDefaultAmount: e.target.value })}
            />
          </label>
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
            </label>
          </div>
        </div>
      </div>

      <div className="row between" style={{ marginBottom: 8 }}>
        <h3 style={{ margin: 0 }}>Corridors</h3>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          disabled={!canEdit}
          onClick={() =>
            setConfig((c) => ({
              ...c,
              corridors: [...(c.corridors ?? []), blankCorridor()],
            }))
          }
        >
          Add corridor
        </button>
      </div>
      <div className="tablewrap" style={{ marginBottom: 20 }}>
        <table>
          <thead>
            <tr>
              <th>On</th>
              <th>Code</th>
              <th>Country</th>
              <th>ISO</th>
              <th>Label</th>
              <th>Symbol</th>
              <th className="n">USD mid</th>
              <th className="n">Buy %</th>
              <th className="n">Sell %</th>
              <th>Rate</th>
              <th>CoinGecko vs</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(config.corridors ?? []).map((row, idx) => (
              <tr key={`corridor-row-${idx}`}>
                <td>
                  <input
                    className="switch"
                    type="checkbox"
                    checked={row.enabled}
                    disabled={!canEdit}
                    onChange={(e) => patchCorridor(idx, { enabled: e.target.checked })}
                    aria-label={`${row.code || "corridor"} enabled`}
                  />
                </td>
                <td>
                  <input
                    style={{ maxWidth: 72 }}
                    value={row.code}
                    disabled={!canEdit}
                    placeholder="ZAR"
                    onChange={(e) => patchCorridor(idx, { code: e.target.value })}
                  />
                </td>
                <td>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <CountryFlag
                      iso={row.countryCode}
                      country={row.country}
                      currency={row.code}
                    />
                    <input
                      style={{ maxWidth: 110 }}
                      value={row.country}
                      disabled={!canEdit}
                      placeholder="South Africa"
                      onChange={(e) => patchCorridor(idx, { country: e.target.value })}
                    />
                  </span>
                </td>
                <td>
                  <input
                    style={{ maxWidth: 52 }}
                    value={row.countryCode ?? ""}
                    disabled={!canEdit}
                    placeholder="ZA"
                    onChange={(e) =>
                      patchCorridor(idx, {
                        countryCode: String(e.target.value).toUpperCase().slice(0, 2),
                      })
                    }
                  />
                </td>
                <td>
                  <input
                    style={{ maxWidth: 140 }}
                    value={row.label}
                    disabled={!canEdit}
                    placeholder="Rand (ZAR)"
                    onChange={(e) => patchCorridor(idx, { label: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    style={{ maxWidth: 64 }}
                    value={row.symbol}
                    disabled={!canEdit}
                    placeholder="R"
                    onChange={(e) => patchCorridor(idx, { symbol: e.target.value })}
                  />
                </td>
                <td className="n">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    style={{ maxWidth: 100, marginLeft: "auto" }}
                    value={row.usdMid}
                    disabled={!canEdit || row.rateMode === "live"}
                    onChange={(e) => patchCorridor(idx, { usdMid: pct(Number(e.target.value)) })}
                  />
                </td>
                <td className="n">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    style={{ maxWidth: 72, marginLeft: "auto" }}
                    value={row.buyMarkupPct}
                    disabled={!canEdit}
                    onChange={(e) =>
                      patchCorridor(idx, { buyMarkupPct: pct(Number(e.target.value)) })
                    }
                  />
                </td>
                <td className="n">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    style={{ maxWidth: 72, marginLeft: "auto" }}
                    value={row.sellMarkupPct}
                    disabled={!canEdit}
                    onChange={(e) =>
                      patchCorridor(idx, { sellMarkupPct: pct(Number(e.target.value)) })
                    }
                  />
                </td>
                <td>
                  <select
                    value={row.rateMode}
                    disabled={!canEdit}
                    onChange={(e) =>
                      patchCorridor(idx, {
                        rateMode: e.target.value === "live" ? "live" : "manual",
                      })
                    }
                  >
                    <option value="live">Live</option>
                    <option value="manual">Manual</option>
                  </select>
                </td>
                <td>
                  <input
                    style={{ maxWidth: 80 }}
                    value={row.coingeckoVs ?? ""}
                    disabled={!canEdit}
                    placeholder="zar"
                    onChange={(e) => patchCorridor(idx, { coingeckoVs: e.target.value })}
                  />
                </td>
                <td className="n">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    disabled={!canEdit}
                    onClick={() =>
                      setConfig((c) => ({
                        ...c,
                        corridors: c.corridors.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted" style={{ marginTop: -12, marginBottom: 20 }}>
        Live mode uses CoinGecko <code>vs_currency</code> when available; otherwise the manual USD
        mid is used. Toggle <b>On</b> to show a corridor on the marketing site.
      </p>

      <h3 style={{ marginBottom: 8 }}>Asset markups</h3>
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
                    onChange={(e) =>
                      patchAsset(idx, { sellSpreadPct: pct(Number(e.target.value)) })
                    }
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
