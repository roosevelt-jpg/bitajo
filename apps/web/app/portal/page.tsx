"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";

type Org = {
  id: string;
  name: string;
  countryCode: string;
  sandbox: boolean;
  kybStatus?: string;
};

export default function BusinessPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [orgs, setOrgs] = useState<Array<{ role: string; organization: Org }>>([]);
  const [name, setName] = useState("");
  const [registrationNo, setRegistrationNo] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [portal, setPortal] = useState<{
    apiKeyCount: number;
    webhookCount: number;
    kybStatus: string;
    corridors: string[];
  } | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [webhookSecret, setWebhookSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const data = await api.listOrgs(userId);
      setOrgs(data.items);
      const first = data.items[0]?.organization.id ?? null;
      const id = selectedId && data.items.some((o) => o.organization.id === selectedId)
        ? selectedId
        : first;
      setSelectedId(id);
      if (id) {
        setPortal(await api.businessPortal(userId, id));
      } else {
        setPortal(null);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load portal");
    } finally {
      setLoading(false);
    }
  }, [router, selectedId]);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  async function createOrg() {
    const userId = loadUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.createOrg({
        userId,
        name,
        countryCode: country,
        sandbox: false,
      });
      setSelectedId(res.organization.id);
      setMessage(`${res.organization.name} is ready`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create org failed");
    } finally {
      setBusy(false);
    }
  }

  async function kyb() {
    const userId = loadUserId();
    if (!userId || !selectedId) return;
    setBusy(true);
    try {
      if (!registrationNo.trim()) {
        setError("Enter the business registration number");
        setBusy(false);
        return;
      }
      const res = await api.submitKyb({
        userId,
        organizationId: selectedId,
        companyName: name,
        registrationNo: registrationNo.trim(),
      });
      setMessage(`Business review ${res.kyb.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "KYB failed");
    } finally {
      setBusy(false);
    }
  }

  async function apiKey() {
    const userId = loadUserId();
    if (!userId || !selectedId) return;
    setBusy(true);
    try {
      const res = await api.createApiKey({
        userId,
        organizationId: selectedId,
        name: "API key",
      });
      setSecret(res.secret);
      setMessage(`API key ${res.apiKey.keyPrefix}… created`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "API key failed");
    } finally {
      setBusy(false);
    }
  }

  async function webhook() {
    const userId = loadUserId();
    if (!userId || !selectedId) return;
    setBusy(true);
    try {
      if (!webhookUrl.trim().startsWith("https://")) {
        setError("Enter an https payment-update URL");
        setBusy(false);
        return;
      }
      const res = await api.registerWebhook({
        userId,
        organizationId: selectedId,
        url: webhookUrl.trim(),
        events: ["payout.settled", "checkout.paid"],
      });
      setWebhookSecret(res.secret);
      setMessage("Webhook endpoint registered");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Webhook failed");
    } finally {
      setBusy(false);
    }
  }

  async function deliver() {
    if (!selectedId) return;
    try {
      const res = await api.deliverWebhooks(selectedId);
      setMessage(`Delivered ${res.delivered.length} webhook(s)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deliver failed");
    }
  }

  return (
    <AppShell country={country} title="Business">
      <section className="rise stack">
        <div className="pagettl">
          <div>
            <h1>Business</h1>
            <p>
              Merchant money: API keys, KYB, pay-link checkouts, and webhook settlement updates —
              built for African corridors.
            </p>
          </div>
        </div>

        <div className="card soft stackv" style={{ marginBottom: 12 }}>
          <strong>What you can ship</strong>
          <ul className="muted" style={{ margin: 0, paddingLeft: 18 }}>
            <li>Hosted checkout sessions for one-off or invoice payments</li>
            <li>Webhook events for payout.settled and checkout.paid</li>
            <li>Corridor-aware payouts once KYB clears</li>
          </ul>
        </div>

        <div className="panel stack">
          <label className="stack" style={{ gap: "0.35rem" }}>
            <span className="muted">Organization name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button type="button" className="btn" disabled={busy || !name.trim()} onClick={() => void createOrg()}>
            Create organization
          </button>
        </div>

        {loading ? <LoadingBlock label="Loading portal…" /> : null}

        {orgs.length > 0 ? (
          <div className="panel stack">
            <label className="stack" style={{ gap: "0.35rem" }}>
              <span className="muted">Organization</span>
              <select
                value={selectedId ?? ""}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  const userId = loadUserId();
                  if (userId && e.target.value) {
                    void api.businessPortal(userId, e.target.value).then(setPortal);
                  }
                }}
              >
                {orgs.map((o) => (
                  <option key={o.organization.id} value={o.organization.id}>
                    {o.organization.name} ({o.role})
                  </option>
                ))}
              </select>
            </label>
            {portal ? (
              <p className="muted" style={{ margin: 0 }}>
                Business review {portal.kybStatus} · keys {portal.apiKeyCount} · payment updates {portal.webhookCount} ·
                countries {portal.corridors.join(", ")}
              </p>
            ) : null}
            <label className="stack" style={{ gap: "0.35rem" }}>
              <span className="muted">Registration number</span>
              <input value={registrationNo} onChange={(e) => setRegistrationNo(e.target.value)} />
            </label>
            <label className="stack" style={{ gap: "0.35rem" }}>
              <span className="muted">Payment update URL</span>
              <input
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://"
              />
            </label>
            <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void kyb()}>
                Submit business details
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => void apiKey()}
              >
                Create API key
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => void webhook()}
              >
                Add payment updates
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => void deliver()}>
                Send pending updates
              </button>
            </div>
          </div>
        ) : null}

        {secret ? (
          <StatusMessage kind="info">
            API secret (copy once): <code>{secret}</code>
          </StatusMessage>
        ) : null}
        {webhookSecret ? (
          <StatusMessage kind="info">
            Webhook secret: <code>{webhookSecret}</code>
          </StatusMessage>
        ) : null}

        {message ? <SuccessMark label={message} /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </AppShell>
  );
}
