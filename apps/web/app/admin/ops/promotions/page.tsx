"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage } from "@/components/ui";

export default function AdminPromotionsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState({ activeCodes: 0, attributions: 0, rewardsPending: 0 });
  const [referrer, setReferrer] = useState(5);
  const [newUser, setNewUser] = useState(5);
  const [qualify, setQualify] = useState(50);
  const [live, setLive] = useState(true);
  const [codes, setCodes] = useState<
    Array<{ code: string; offer: string; used: number; cap: number; endsAt: string; status: string }>
  >([]);
  const [broadcasts, setBroadcasts] = useState<
    Array<{ id: string; title: string; sendAt: string; status: string; audience: string }>
  >([]);
  const [title, setTitle] = useState("Zero fees on USDT sells this weekend");
  const [message, setMessage] = useState("Sell USDT with no withdrawal fee from Friday to Sunday.");
  const [audience, setAudience] = useState("All users");
  const [sendAt, setSendAt] = useState("");
  const [newCode, setNewCode] = useState("CEDIS10");
  const [newOffer, setNewOffer] = useState("10% off USDT→Cedis convert fee");
  const [newCap, setNewCap] = useState(2000);
  const [newEnds, setNewEnds] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    void api
      .opsPromotions()
      .then((r) => {
        setStats(r.stats);
        setReferrer(r.config.referral.referrerRewardUsdMinor / 100);
        setNewUser(r.config.referral.newUserRewardUsdMinor / 100);
        setQualify(r.config.referral.qualifyingTradeUsdMinor / 100);
        setLive(r.config.referral.live);
        setCodes(r.config.codes);
        setBroadcasts(r.config.broadcasts);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    if (!sendAt) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setMinutes(0, 0, 0);
      setSendAt(d.toISOString().slice(0, 16));
    }
  }, [load, sendAt]);

  async function saveReferral() {
    setBusy(true);
    setToast(null);
    try {
      await api.opsSavePromotions({
        referral: {
          referrerRewardUsdMinor: Math.round(referrer * 100),
          newUserRewardUsdMinor: Math.round(newUser * 100),
          qualifyingTradeUsdMinor: Math.round(qualify * 100),
          live,
        },
      });
      setToast("Referral settings saved");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function addPromoCode() {
    if (!newCode.trim()) return;
    setBusy(true);
    setToast(null);
    try {
      const endsAt =
        newEnds ||
        (() => {
          const d = new Date();
          d.setMonth(d.getMonth() + 2);
          return d.toISOString().slice(0, 10);
        })();
      const next = [
        {
          code: newCode.trim().toUpperCase(),
          offer: newOffer.trim() || "Promo offer",
          used: 0,
          cap: newCap || 1000,
          endsAt,
          status: "Live" as const,
        },
        ...codes.map((c) => ({
          code: c.code,
          offer: c.offer,
          used: c.used,
          cap: c.cap,
          endsAt: c.endsAt,
          status: (c.status === "Live" || c.status === "Scheduled" || c.status === "Ended"
            ? c.status
            : "Live") as "Live" | "Scheduled" | "Ended",
        })),
      ];
      await api.opsSavePromotions({ codes: next });
      setToast(`Promo ${newCode.trim().toUpperCase()} live`);
      setNewCode("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function schedule() {
    setBusy(true);
    setToast(null);
    try {
      const res = await api.opsScheduleBroadcast({
        title,
        message,
        audience,
        channels: ["push", "email"],
        sendAt: new Date(sendAt).toISOString(),
      });
      setToast(`Broadcast scheduled · ${res.broadcast.id}`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Schedule failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminChrome
      title="Promotions and broadcast"
      subtitle="Referral programme, promo codes, and scheduled messages."
      active="/admin/ops/promotions"
    >
      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {loading ? <LoadingBlock label="Loading promotions…" /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {!loading && !error ? (
        <>
          <p className="muted small" style={{ marginBottom: 12 }}>
            Live referral codes {stats.activeCodes} · attributions {stats.attributions} · pending
            rewards {stats.rewardsPending}
          </p>
          <div className="grid2">
            <div className="card stackv">
              <h3>Referral programme</h3>
              <div className="grid2" style={{ gap: 12 }}>
                <label className="f">
                  Referrer reward ($)
                  <input
                    type="number"
                    value={referrer}
                    onChange={(e) => setReferrer(Number(e.target.value))}
                  />
                </label>
                <label className="f">
                  New user reward ($)
                  <input
                    type="number"
                    value={newUser}
                    onChange={(e) => setNewUser(Number(e.target.value))}
                  />
                </label>
              </div>
              <label className="f">
                Qualifying trade ($)
                <input
                  type="number"
                  value={qualify}
                  onChange={(e) => setQualify(Number(e.target.value))}
                />
              </label>
              <label className="row between">
                <span>Programme live</span>
                <input
                  type="checkbox"
                  className="switch"
                  checked={live}
                  onChange={(e) => setLive(e.target.checked)}
                />
              </label>
              <button
                type="button"
                className="btn btn-primary"
                style={{ justifySelf: "start" }}
                disabled={busy}
                onClick={() => void saveReferral()}
              >
                Save
              </button>
            </div>

            <div className="card stackv">
              <h3>Send a broadcast</h3>
              <label className="f">
                Audience
                <select value={audience} onChange={(e) => setAudience(e.target.value)}>
                  <option>All users</option>
                  <option>Verified, inactive 30 days</option>
                  <option>Tier 1 only</option>
                  <option>Card holders</option>
                </select>
              </label>
              <label className="f">
                Title
                <input value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <label className="f">
                Message
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
              </label>
              <label className="f">
                Send at
                <input
                  type="datetime-local"
                  value={sendAt}
                  onChange={(e) => setSendAt(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn btn-primary"
                style={{ justifySelf: "start" }}
                disabled={busy}
                onClick={() => void schedule()}
              >
                Schedule
              </button>
            </div>
          </div>

          <div className="card stackv" style={{ marginTop: 16 }}>
            <h3>Create promo code</h3>
            <div className="grid2">
              <label className="f">
                Code
                <input value={newCode} onChange={(e) => setNewCode(e.target.value)} />
              </label>
              <label className="f">
                Cap
                <input
                  type="number"
                  value={newCap}
                  onChange={(e) => setNewCap(Number(e.target.value) || 0)}
                />
              </label>
              <label className="f">
                Offer
                <input value={newOffer} onChange={(e) => setNewOffer(e.target.value)} />
              </label>
              <label className="f">
                Ends
                <input
                  type="date"
                  value={newEnds}
                  onChange={(e) => setNewEnds(e.target.value)}
                />
              </label>
            </div>
            <button
              type="button"
              className="btn btn-gradient"
              style={{ justifySelf: "start" }}
              disabled={busy}
              onClick={() => void addPromoCode()}
            >
              Add promo code
            </button>
          </div>

          <div className="tablewrap" style={{ marginTop: 16 }}>
            <table className="stack">
              <thead>
                <tr>
                  <th>Promo code</th>
                  <th>Offer</th>
                  <th className="n">Used</th>
                  <th>Ends</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {codes.map((c) => (
                  <tr key={c.code}>
                    <td data-l="Code">
                      <b>{c.code}</b>
                    </td>
                    <td data-l="Offer">{c.offer}</td>
                    <td className="n" data-l="Used">
                      {c.used.toLocaleString()} / {c.cap.toLocaleString()}
                    </td>
                    <td data-l="Ends">{c.endsAt}</td>
                    <td data-l="Status">
                      <span className="pill">{c.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {broadcasts.length > 0 ? (
            <>
              <h3 style={{ marginTop: 20, marginBottom: 8 }}>Scheduled broadcasts</h3>
              <div className="tablewrap">
                <table className="stack">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Audience</th>
                      <th>Send at</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {broadcasts.map((b) => (
                      <tr key={b.id}>
                        <td data-l="Title">{b.title}</td>
                        <td data-l="Audience">{b.audience}</td>
                        <td data-l="Send">{new Date(b.sendAt).toLocaleString()}</td>
                        <td data-l="Status">
                          <span className="pill">{b.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </>
      ) : null}
    </AdminChrome>
  );
}
