"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import type {
  MobileAppConfig,
  MobileBanner,
  MobileCmsState,
  MobileOnboardingSlide,
  MobileQuickAction,
} from "@/lib/cms/mobile-store";

type Tab = "strings" | "onboarding" | "actions" | "banners" | "config";

type StringRow = {
  key: string;
  value: string;
  defaultValue: string;
  overridden: boolean;
};

export function MobileCmsClient() {
  const { can } = useCmsMe();
  const canEdit = can("edit_draft");
  const [tab, setTab] = useState<Tab>("config");
  const [state, setState] = useState<MobileCmsState | null>(null);
  const [routes, setRoutes] = useState<string[]>([]);
  const [strings, setStrings] = useState<StringRow[]>([]);
  const [stringDraft, setStringDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [previewKey, setPreviewKey] = useState("mobile.home.greeting");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [mobileRes, stringsRes] = await Promise.all([
        cmsFetch("/api/cms/mobile"),
        cmsFetch("/api/cms/strings"),
      ]);
      const mobile = (await mobileRes.json()) as MobileCmsState & {
        routes?: string[];
        error?: string;
      };
      if (!mobileRes.ok) throw new Error(mobile.error ?? "Failed to load mobile CMS");
      setState({
        onboarding: mobile.onboarding,
        quickActions: mobile.quickActions,
        banners: mobile.banners ?? [],
        config: mobile.config,
      });
      setRoutes(mobile.routes ?? []);

      const sdata = (await stringsRes.json()) as { items?: StringRow[]; error?: string };
      if (!stringsRes.ok) throw new Error(sdata.error ?? "Failed to load strings");
      const rows = (sdata.items ?? []).filter((r) => r.key.startsWith("mobile."));
      setStrings(rows);
      const d: Record<string, string> = {};
      for (const r of rows) d[r.key] = r.value;
      setStringDraft(d);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load failed");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredStrings = useMemo(() => {
    if (!q) return strings;
    const needle = q.toLowerCase();
    return strings.filter((r) => `${r.key} ${r.value}`.toLowerCase().includes(needle));
  }, [strings, q]);

  const previewValue = stringDraft[previewKey] ?? previewKey;

  async function saveMobile() {
    if (!state) return;
    setBusy(true);
    setToast(null);
    try {
      const res = await cmsFetch("/api/cms/mobile", {
        method: "PUT",
        body: JSON.stringify(state),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setToast("Mobile CMS saved — apps pick up on next sync");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function saveStrings() {
    setBusy(true);
    setToast(null);
    try {
      const res = await cmsFetch("/api/cms/strings", {
        method: "PUT",
        body: JSON.stringify({ overrides: stringDraft }),
      });
      if (!res.ok) throw new Error("Save strings failed");
      setToast("Mobile strings saved");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  function updateConfig<K extends keyof MobileAppConfig>(key: K, value: MobileAppConfig[K]) {
    setState((s) => (s ? { ...s, config: { ...s.config, [key]: value } } : s));
  }

  function updateSlide(id: string, patch: Partial<MobileOnboardingSlide>) {
    setState((s) =>
      s
        ? {
            ...s,
            onboarding: s.onboarding.map((slide) =>
              slide.id === id ? { ...slide, ...patch } : slide,
            ),
          }
        : s,
    );
  }

  function updateAction(id: string, patch: Partial<MobileQuickAction>) {
    setState((s) =>
      s
        ? {
            ...s,
            quickActions: s.quickActions.map((a) => (a.id === id ? { ...a, ...patch } : a)),
          }
        : s,
    );
  }

  function updateBanner(id: string, patch: Partial<MobileBanner>) {
    setState((s) =>
      s
        ? {
            ...s,
            banners: s.banners.map((b) => (b.id === id ? { ...b, ...patch } : b)),
          }
        : s,
    );
  }

  return (
    <>
      <div className="pagettl">
        <div>
          <h1>Mobile app</h1>
          <p>
            CMS for Expo: strings, onboarding, quick actions, banners, and AppConfig. Served by{" "}
            <code>GET /api/mobile/content</code>.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !canEdit}
          onClick={() => void (tab === "strings" ? saveStrings() : saveMobile())}
        >
          Save {tab === "strings" ? "strings" : "mobile CMS"}
        </button>
      </div>

      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      <div className="seg" style={{ marginBottom: 16 }}>
        {(
          [
            ["strings", "Strings"],
            ["onboarding", "Onboarding"],
            ["actions", "Quick actions"],
            ["banners", "Banners"],
            ["config", "App config"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "on" : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "strings" ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 20 }}>
          <div>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search mobile.* keys…"
              style={{ maxWidth: 320, marginBottom: 12 }}
            />
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Key</th>
                    <th>Value</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredStrings.map((r) => (
                    <tr key={r.key}>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => setPreviewKey(r.key)}
                        >
                          <code>{r.key}</code>
                        </button>
                        {r.overridden ? <span className="pill brand">Edited</span> : null}
                      </td>
                      <td>
                        <input
                          value={stringDraft[r.key] ?? ""}
                          onChange={(e) =>
                            setStringDraft({ ...stringDraft, [r.key]: e.target.value })
                          }
                          disabled={!canEdit}
                          style={{ minWidth: 200 }}
                        />
                      </td>
                      <td className="muted small">{r.defaultValue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div
            style={{
              border: "1px solid #e1e4ef",
              borderRadius: 28,
              padding: 16,
              width: 260,
              height: 480,
              background: "#fff",
              boxShadow: "0 12px 40px rgba(11,13,23,.12)",
            }}
          >
            <div className="small muted">Phone preview</div>
            <div style={{ marginTop: 40, textAlign: "center" }}>
              <div style={{ fontWeight: 800, fontSize: 22, letterSpacing: "-0.03em" }}>bitajo</div>
              <p style={{ marginTop: 24, fontSize: 18, fontWeight: 700 }}>{previewValue}</p>
              <p className="small muted" style={{ marginTop: 8 }}>
                {previewKey}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "onboarding" && state ? (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Title</th>
                <th>Body</th>
                <th>Visible</th>
              </tr>
            </thead>
            <tbody>
              {state.onboarding
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((slide) => (
                  <tr key={slide.id}>
                    <td>
                      <input
                        type="number"
                        value={slide.order}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateSlide(slide.id, { order: Number(e.target.value) || 0 })
                        }
                        style={{ width: 64 }}
                      />
                    </td>
                    <td>
                      <input
                        value={slide.title}
                        disabled={!canEdit}
                        onChange={(e) => updateSlide(slide.id, { title: e.target.value })}
                      />
                    </td>
                    <td>
                      <textarea
                        value={slide.body}
                        disabled={!canEdit}
                        onChange={(e) => updateSlide(slide.id, { body: e.target.value })}
                        rows={2}
                        style={{ minWidth: 240 }}
                      />
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={slide.visible}
                        disabled={!canEdit}
                        onChange={(e) => updateSlide(slide.id, { visible: e.target.checked })}
                      />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "actions" && state ? (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Placement</th>
                <th>Label</th>
                <th>Icon</th>
                <th>Route</th>
                <th>Order</th>
                <th>Visible</th>
              </tr>
            </thead>
            <tbody>
              {state.quickActions
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((a) => (
                  <tr key={a.id}>
                    <td>
                      <code>{a.id}</code>
                    </td>
                    <td>{a.placement}</td>
                    <td>
                      <input
                        value={a.label}
                        disabled={!canEdit}
                        onChange={(e) => updateAction(a.id, { label: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        value={a.iconKey}
                        disabled={!canEdit}
                        onChange={(e) => updateAction(a.id, { iconKey: e.target.value })}
                        style={{ width: 90 }}
                      />
                    </td>
                    <td>
                      <select
                        value={a.route}
                        disabled={!canEdit}
                        onChange={(e) => updateAction(a.id, { route: e.target.value })}
                      >
                        {routes.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        value={a.order}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateAction(a.id, { order: Number(e.target.value) || 0 })
                        }
                        style={{ width: 64 }}
                      />
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={a.visible}
                        disabled={!canEdit}
                        onChange={(e) => updateAction(a.id, { visible: e.target.checked })}
                      />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "banners" && state ? (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Placement</th>
                <th>Title</th>
                <th>Body</th>
                <th>Route</th>
                <th>Tone</th>
                <th>Order</th>
                <th>Visible</th>
              </tr>
            </thead>
            <tbody>
              {state.banners
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((b) => (
                  <tr key={b.id}>
                    <td>
                      <code>{b.id}</code>
                    </td>
                    <td>{b.placement}</td>
                    <td>
                      <input
                        value={b.title}
                        disabled={!canEdit}
                        onChange={(e) => updateBanner(b.id, { title: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        value={b.body}
                        disabled={!canEdit}
                        onChange={(e) => updateBanner(b.id, { body: e.target.value })}
                      />
                    </td>
                    <td>
                      <select
                        value={b.route ?? ""}
                        disabled={!canEdit}
                        onChange={(e) => updateBanner(b.id, { route: e.target.value || undefined })}
                      >
                        <option value="">—</option>
                        {routes.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        value={b.tone ?? "brand"}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateBanner(b.id, {
                            tone: e.target.value as MobileBanner["tone"],
                          })
                        }
                      >
                        <option value="brand">brand</option>
                        <option value="lime">lime</option>
                        <option value="warn">warn</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        value={b.order}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateBanner(b.id, { order: Number(e.target.value) || 0 })
                        }
                        style={{ width: 64 }}
                      />
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        checked={b.visible}
                        disabled={!canEdit}
                        onChange={(e) => updateBanner(b.id, { visible: e.target.checked })}
                      />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "config" && state ? (
        <div style={{ display: "grid", gap: 14, maxWidth: 560 }}>
          <label className="f">
            Min supported version
            <input
              value={state.config.minSupportedVersion}
              disabled={!canEdit}
              onChange={(e) => updateConfig("minSupportedVersion", e.target.value)}
            />
          </label>
          <label className="f">
            Latest version
            <input
              value={state.config.latestVersion}
              disabled={!canEdit}
              onChange={(e) => updateConfig("latestVersion", e.target.value)}
            />
          </label>
          <label className="f">
            Force update message
            <input
              value={state.config.forceUpdateMessage}
              disabled={!canEdit}
              onChange={(e) => updateConfig("forceUpdateMessage", e.target.value)}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={state.config.maintenanceMode}
              disabled={!canEdit}
              onChange={(e) => updateConfig("maintenanceMode", e.target.checked)}
            />{" "}
            Maintenance mode
          </label>
          <label className="f">
            Maintenance message
            <input
              value={state.config.maintenanceMessage}
              disabled={!canEdit}
              onChange={(e) => updateConfig("maintenanceMessage", e.target.value)}
            />
          </label>
          <label className="f">
            Support hours
            <input
              value={state.config.supportHours}
              disabled={!canEdit}
              onChange={(e) => updateConfig("supportHours", e.target.value)}
            />
          </label>
          <div>
            <div className="small muted" style={{ marginBottom: 8 }}>
              Feature flags
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              {Object.entries(state.config.featureFlags).map(([flag, on]) => (
                <label key={flag} className="check">
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={!canEdit}
                    onChange={(e) =>
                      updateConfig("featureFlags", {
                        ...state.config.featureFlags,
                        [flag]: e.target.checked,
                      })
                    }
                  />{" "}
                  {flag}
                </label>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
