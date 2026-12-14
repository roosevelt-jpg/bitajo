"use client";

import { useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import type { ActivityEmailKind } from "@/lib/cms/email-brand";
import type { NotifyConfig, NotifyOutboxItem } from "@/lib/cms/notify-store";
import type { CmsAuditEvent } from "@/lib/cms/cms-audit";

export function SecurityNotifyEditor({
  initialConfig,
  initialOutbox,
  initialAudit,
}: {
  initialConfig: NotifyConfig;
  initialOutbox: NotifyOutboxItem[];
  initialAudit: CmsAuditEvent[];
}) {
  const { can } = useCmsMe();
  const canEdit = can("edit_draft");
  const [config, setConfig] = useState(initialConfig);
  const [outbox, setOutbox] = useState(initialOutbox);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setToast(null);
    setError(null);
    try {
      const res = await cmsFetch("/api/cms/notify", {
        method: "PUT",
        body: JSON.stringify({
          prefs: config.prefs,
          security: config.security,
          fromName: config.fromName,
          fromEmail: config.fromEmail,
          logoPath: config.logoPath,
        }),
      });
      const data = (await res.json()) as {
        config?: NotifyConfig;
        outbox?: NotifyOutboxItem[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      if (data.config) setConfig(data.config);
      if (data.outbox) setOutbox(data.outbox);
      setToast("Security & notification settings saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function preview(kind: ActivityEmailKind) {
    setBusy(true);
    setError(null);
    try {
      const res = await cmsFetch("/api/cms/notify", {
        method: "PUT",
        body: JSON.stringify({ preview: { kind, to: "preview@sawamoney.com" } }),
      });
      const data = (await res.json()) as {
        preview?: NotifyOutboxItem;
        outbox?: NotifyOutboxItem[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Preview failed");
      if (data.outbox) setOutbox(data.outbox);
      setPreviewHtml(data.preview?.html ?? null);
      setToast(`Preview queued · ${data.preview?.subject ?? kind}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="pagettl">
        <div>
          <h1 className="gradient-text">Security &amp; emails</h1>
          <p>
            Device / IP verification policy, branded activity emails, notification toggles, and CMS
            audit trail.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-gradient"
          disabled={busy || !canEdit}
          onClick={() => void save()}
        >
          Save settings
        </button>
      </div>

      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      <div className="grid2" style={{ marginBottom: 20 }}>
        <div className="card stackv">
          <h3>Device &amp; IP verification</h3>
          {(
            [
              ["requireDeviceVerification", "Require verification for new devices"],
              ["alertOnIpChange", "Email on IP change"],
              ["requireStepUpOnIpChange", "Step-up MFA when IP changes"],
              ["alertOnLogin", "Email on every successful login"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="row between">
              <span>{label}</span>
              <input
                className="switch"
                type="checkbox"
                checked={Boolean(config.security[key])}
                disabled={!canEdit}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    security: { ...c.security, [key]: e.target.checked },
                  }))
                }
              />
            </label>
          ))}
          <label className="f">
            Retain audit logs (days)
            <input
              type="number"
              min="7"
              max="365"
              value={config.security.retainAuditDays}
              disabled={!canEdit}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  security: {
                    ...c.security,
                    retainAuditDays: Number(e.target.value) || 90,
                  },
                }))
              }
            />
          </label>
        </div>

        <div className="card stackv">
          <h3>Email notifications</h3>
          {(
            [
              ["emailLogin", "Logins"],
              ["emailNewDevice", "New devices"],
              ["emailIpChange", "IP changes"],
              ["emailTransfers", "Transfers"],
              ["emailConverts", "Converts"],
              ["emailDeposits", "Deposits"],
              ["emailWithdrawals", "Withdrawals"],
              ["emailPromos", "Promo applied"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="row between">
              <span>{label}</span>
              <input
                className="switch"
                type="checkbox"
                checked={Boolean(config.prefs[key])}
                disabled={!canEdit}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    prefs: { ...c.prefs, [key]: e.target.checked },
                  }))
                }
              />
            </label>
          ))}
        </div>
      </div>

      <div className="card stackv" style={{ marginBottom: 20 }}>
        <div className="row between">
          <h3>Branded email previews</h3>
          <div className="row">
            {(
              [
                ["account_created", "Account created"],
                ["email_verify", "Verify email"],
                ["login", "Login"],
                ["password_reset", "Reset password"],
                ["new_device", "New device"],
                ["ip_change", "IP change"],
                ["device_verify", "Verify code"],
                ["convert", "Convert"],
                ["transfer", "Transfer"],
                ["deposit", "Deposit"],
                ["withdrawal", "Withdrawal"],
                ["promo", "Promo"],
                ["security", "Security"],
              ] as const
            ).map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                className="btn btn-sm btn-ghost"
                disabled={busy}
                onClick={() => void preview(kind)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          Logo: <code>{config.logoPath}</code> · From {config.fromName} &lt;{config.fromEmail}&gt;
        </p>
        {previewHtml ? (
          <iframe
            title="Email preview"
            srcDoc={previewHtml}
            style={{
              width: "100%",
              minHeight: 420,
              border: "1px solid var(--line)",
              borderRadius: 16,
              background: "#eef0f7",
            }}
          />
        ) : (
          <p className="muted">Generate a preview to see the branded template with our logo.</p>
        )}
      </div>

      <h3 style={{ marginBottom: 8 }}>Email outbox</h3>
      <div className="tablewrap" style={{ marginBottom: 24 }}>
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>To</th>
              <th>Kind</th>
              <th>Subject</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {outbox.length === 0 ? (
              <tr>
                <td colSpan={5} className="muted">
                  No emails yet — previews and live activity land here.
                </td>
              </tr>
            ) : (
              outbox.map((row) => (
                <tr key={row.id}>
                  <td>{new Date(row.at).toLocaleString()}</td>
                  <td>{row.to}</td>
                  <td>{row.kind}</td>
                  <td>{row.subject}</td>
                  <td>
                    <span className="pill">{row.status}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h3 style={{ marginBottom: 8 }}>CMS audit log</h3>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Action</th>
              <th>Actor</th>
              <th>Entity</th>
            </tr>
          </thead>
          <tbody>
            {initialAudit.length === 0 ? (
              <tr>
                <td colSpan={4} className="muted">
                  No CMS audit events yet.
                </td>
              </tr>
            ) : (
              initialAudit.map((ev) => (
                <tr key={ev.id}>
                  <td>{new Date(ev.at).toLocaleString()}</td>
                  <td>
                    <code>{ev.action}</code>
                  </td>
                  <td>
                    {ev.actorRole} · {ev.via}
                  </td>
                  <td>
                    {ev.entityType}
                    {ev.entityId ? ` / ${ev.entityId}` : ""}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
