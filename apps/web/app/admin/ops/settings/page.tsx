"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

type Platform = Awaited<ReturnType<typeof api.opsPlatform>>["platform"];

function formatNgn(minor: number | null) {
  if (minor == null) return "No cap";
  return (minor / 100).toLocaleString("en-NG");
}

function parseNgn(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim().toLowerCase();
  if (!cleaned || cleaned === "no cap" || cleaned === "none") return null;
  const n = Number(cleaned);
  if (Number.isNaN(n)) return null;
  return Math.round(n * 100);
}

export default function AdminSettingsPage() {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    void api
      .opsPlatform()
      .then((r) => {
        setPlatform(r.platform);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    if (!platform) return;
    setBusy(true);
    setToast(null);
    try {
      await api.opsSavePlatform({ platform, syncFlags: true });
      setToast("Settings saved · product flags synced");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  if (!platform && loading) {
    return (
      <AdminChrome title="Platform settings" active="/admin/ops/settings">
        <LoadingBlock label="Loading settings…" />
      </AdminChrome>
    );
  }

  if (!platform) {
    return (
      <AdminChrome title="Platform settings" active="/admin/ops/settings">
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </AdminChrome>
    );
  }

  const s = platform.switches;

  return (
    <AdminChrome
      title="Platform settings"
      subtitle="Feature switches sync to live ops flags. Limits and security persist in ops config."
      active="/admin/ops/settings"
    >
      <div className="row" style={{ justifyContent: "flex-end", marginBottom: 12 }}>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void save()}>
          Save
        </button>
      </div>
      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      <div className="grid2">
        <div className="card stackv">
          <h3>Feature switches</h3>
          {(
            [
              ["cryptoBuySell", "Crypto buy and sell"],
              ["nairaWithdrawals", "Naira withdrawals"],
              ["giftCardTrades", "Gift card trades"],
              ["virtualCards", "Virtual cards"],
              ["newSignups", "New sign-ups"],
              ["maintenanceMode", "Maintenance mode"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="row between">
              <span>
                {key === "maintenanceMode" ? (
                  <>
                    <b>Maintenance mode</b>
                    <br />
                    <span className="small muted">Shows a banner and pauses money movement</span>
                  </>
                ) : (
                  label
                )}
              </span>
              <input
                type="checkbox"
                className="switch"
                checked={s[key]}
                onChange={(e) =>
                  setPlatform({
                    ...platform,
                    switches: { ...s, [key]: e.target.checked },
                  })
                }
              />
            </label>
          ))}
        </div>

        <div className="card">
          <h3>Limits by tier (₦)</h3>
          <div className="tablewrap" style={{ marginTop: 10 }}>
            <table>
              <thead>
                <tr>
                  <th>Tier</th>
                  <th className="n">Daily</th>
                  <th className="n">Monthly</th>
                </tr>
              </thead>
              <tbody>
                {platform.limitsNgn.map((row, idx) => (
                  <tr key={row.tier}>
                    <td>{row.tier}</td>
                    <td className="n">
                      <input
                        style={{ width: 130, textAlign: "right" }}
                        value={formatNgn(row.dailyMinor)}
                        aria-label={`${row.tier} daily`}
                        onChange={(e) => {
                          const next = [...platform.limitsNgn];
                          next[idx] = { ...row, dailyMinor: parseNgn(e.target.value) };
                          setPlatform({ ...platform, limitsNgn: next });
                        }}
                      />
                    </td>
                    <td className="n">
                      <input
                        style={{ width: 130, textAlign: "right" }}
                        value={formatNgn(row.monthlyMinor)}
                        aria-label={`${row.tier} monthly`}
                        onChange={(e) => {
                          const next = [...platform.limitsNgn];
                          next[idx] = { ...row, monthlyMinor: parseNgn(e.target.value) };
                          setPlatform({ ...platform, limitsNgn: next });
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card stackv">
          <h3>Supported assets and networks</h3>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            {platform.assets.map((a) => (
              <span key={a} className="pill">
                {a}
              </span>
            ))}
          </div>
          <p className="small muted">Asset catalog edits land with custody network config.</p>
        </div>

        <div className="card stackv">
          <h3>Admin security</h3>
          <label className="row between">
            <span>Require 2FA for all staff</span>
            <input
              type="checkbox"
              className="switch"
              checked={platform.security.requireStaff2fa}
              onChange={(e) =>
                setPlatform({
                  ...platform,
                  security: { ...platform.security, requireStaff2fa: e.target.checked },
                })
              }
            />
          </label>
          <label className="row between">
            <span>Office IP allow-list</span>
            <input
              type="checkbox"
              className="switch"
              checked={platform.security.officeIpAllowList}
              onChange={(e) =>
                setPlatform({
                  ...platform,
                  security: { ...platform.security, officeIpAllowList: e.target.checked },
                })
              }
            />
          </label>
          <label className="row between">
            <span>Two-person approval above ₦20m</span>
            <input
              type="checkbox"
              className="switch"
              checked={platform.security.twoPersonAboveMinor >= 20_000_000_00}
              onChange={(e) =>
                setPlatform({
                  ...platform,
                  security: {
                    ...platform.security,
                    twoPersonAboveMinor: e.target.checked ? 20_000_000_00 : 0,
                  },
                })
              }
            />
          </label>
          <label className="f">
            Session timeout
            <select
              value={platform.security.sessionTimeoutMinutes}
              onChange={(e) =>
                setPlatform({
                  ...platform,
                  security: {
                    ...platform.security,
                    sessionTimeoutMinutes: Number(e.target.value),
                  },
                })
              }
            >
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
            </select>
          </label>
        </div>
      </div>
    </AdminChrome>
  );
}
