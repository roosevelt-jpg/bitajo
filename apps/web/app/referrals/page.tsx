"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";
import { getSiteUrl } from "@/lib/site-url";
import { referralInviteUrl } from "@/lib/referral";

export default function ReferralsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [code, setCode] = useState<string | null>(null);
  const [invited, setInvited] = useState(0);
  const [rewards, setRewards] = useState<
    Array<{ id: string; status: string; amountMinor: string; assetCode: string }>
  >([]);
  const [applyCode, setApplyCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inviteLink = useMemo(
    () => (code ? referralInviteUrl(code, getSiteUrl()) : null),
    [code],
  );

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      await api.ensureReferralCode(userId);
      const summary = await api.referralSummary(userId);
      setCode(summary.code);
      setInvited(summary.invited);
      setRewards(summary.rewards);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load referrals");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setCountry(loadCountry() ?? "GH");
    void refresh();
  }, [refresh]);

  async function copyInvite() {
    if (!inviteLink || !code) return;
    try {
      await navigator.clipboard?.writeText(inviteLink);
      setMessage("Invite link copied — friends open it to join with your code");
    } catch {
      setMessage(inviteLink);
    }
  }

  async function apply() {
    const userId = loadUserId();
    if (!userId) return;
    setError(null);
    try {
      await api.applyReferral({ refereeUserId: userId, code: applyCode.trim() });
      setMessage("Referral code applied — reward pays after qualified deposit");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Apply failed");
    }
  }

  return (
    <AppShell country={country} title="Rewards">
      <div className="pagettl">
        <div>
          <h1>Rewards</h1>
          <p>Invite friends — $5 USD after their first qualified deposit.</p>
        </div>
      </div>
      {loading ? <LoadingBlock label="Loading…" /> : null}
      {!loading ? (
        <div className="panel2">
          <div className="card" style={{ background: "var(--lime)", border: 0, color: "#0b0d17" }}>
            <h3>Your invite link</h3>
            <div style={{ font: "800 28px/1.2 var(--display)", marginTop: 10 }}>{code ?? "—"}</div>
            {inviteLink ? (
              <p className="small" style={{ marginTop: 8, wordBreak: "break-all" }}>
                {inviteLink}
              </p>
            ) : null}
            <p style={{ marginTop: 8 }}>Invited {invited}</p>
            <div className="row" style={{ marginTop: 14, gap: 8 }}>
              <button type="button" className="btn btn-primary" onClick={() => void copyInvite()}>
                Copy invite link
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => code && void navigator.clipboard?.writeText(code)}
              >
                Copy code only
              </button>
            </div>
          </div>
          <div className="card soft stackv">
            <h3>Apply a code</h3>
            <label className="f">
              Code
              <input
                value={applyCode}
                onChange={(e) => setApplyCode(e.target.value)}
                placeholder="Sawa-XXXXXX"
              />
            </label>
            <button type="button" className="btn btn-primary" onClick={() => void apply()}>
              Apply
            </button>
            {rewards.length > 0 ? (
              <div className="list" style={{ marginTop: 8 }}>
                {rewards.map((r) => (
                  <div key={r.id} className="li">
                    <div className="grow">
                      <div className="t">
                        {formatMinor(r.amountMinor, r.assetCode)} {r.assetCode}
                      </div>
                    </div>
                    <span className="pill">{r.status}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </AppShell>
  );
}
