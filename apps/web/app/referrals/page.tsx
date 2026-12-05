"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, formatMinor, loadUserId } from "@/lib/api";
import { LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function ReferralsPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [code, setCode] = useState<string | null>(null);
  const [invited, setInvited] = useState(0);
  const [rewards, setRewards] = useState<
    Array<{ id: string; status: string; amountMinor: string; assetCode: string }>
  >([]);
  const [applyCode, setApplyCode] = useState("");
  const [loading, setLoading] = useState(true);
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
    setCountry(loadCountry() ?? "NG");
    void refresh();
  }, [refresh]);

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

  async function simulateQualify() {
    const userId = loadUserId();
    if (!userId) return;
    try {
      const res = await api.qualifyReferral(userId);
      setMessage(
        `Reward ${res.reward.status} · ${formatMinor(res.reward.amountMinor, "USD")} USD`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Qualify failed");
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Referrals"
          subtitle="Invite friends — $5 USD after their first qualified deposit."
          country={country}
        />

        {loading ? <LoadingBlock label="Loading…" /> : null}

        {!loading ? (
          <>
            <div className="panel stack">
              <span className="muted">Your invite code</span>
              <code style={{ color: "var(--sand)", fontSize: "1.25rem" }}>{code ?? "—"}</code>
              <p className="muted" style={{ margin: 0 }}>
                Invited {invited}
              </p>
            </div>

            <div className="panel stack">
              <strong>Apply a code</strong>
              <input
                value={applyCode}
                onChange={(e) => setApplyCode(e.target.value)}
                placeholder="BITAJO-XXXXXX"
              />
              <button type="button" className="btn" onClick={() => void apply()}>
                Apply
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => void simulateQualify()}>
                Simulate qualify (demo)
              </button>
            </div>

            {rewards.length > 0 ? (
              <div className="stack" style={{ gap: 0 }}>
                {rewards.map((r) => (
                  <div
                    key={r.id}
                    className="row"
                    style={{ padding: "0.75rem 0", borderBottom: "1px solid var(--border)" }}
                  >
                    <span>
                      {formatMinor(r.amountMinor, r.assetCode)} {r.assetCode}
                    </span>
                    <span className="muted">{r.status}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </>
        ) : null}

        {message ? <SuccessMark label={message} /> : null}
        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
