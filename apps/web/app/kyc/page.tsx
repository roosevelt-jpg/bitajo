"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { EmptyState, LoadingBlock, PageHeader, StatusMessage, SuccessMark } from "@/components/ui";

export default function KycPage() {
  const router = useRouter();
  const [country, setCountry] = useState<"NG" | "GH">("NG");
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState("L0");
  const [docs, setDocs] = useState<string[]>([]);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [caseStatus, setCaseStatus] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.kycStatus(userId);
      setCountry((res.countryCode as "NG" | "GH") || loadCountry() || "NG");
      setTier(res.kycTier);
      setDocs(res.requiredDocs);
      setCaseStatus(res.latestCase?.status ?? null);
      setCaseId(res.latestCase?.id ?? null);
      setSubmitted((res.latestCase?.documents ?? []).map((d) => d.docType));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load KYC");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function start(tierTarget: "L1" | "L2") {
    const userId = loadUserId();
    if (!userId) return;
    setPending(true);
    setError(null);
    try {
      const res = await api.startKyc(userId, tierTarget);
      setDocs(res.requiredDocs);
      setCaseStatus(res.case.status);
      setCaseId(res.case.id);
      setNote(res.note);
      setSubmitted([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start KYC");
    } finally {
      setPending(false);
    }
  }

  async function uploadAll() {
    const userId = loadUserId();
    if (!userId || !caseId) return;
    setPending(true);
    setError(null);
    try {
      for (const docType of docs) {
        if (docType === "SELFIE_LIVENESS") {
          await api.submitKycLiveness({
            userId,
            caseId,
            selfieStorageKey: `mock://liveness/${userId}/${Date.now()}`,
          });
        } else {
          await api.submitKycDoc({
            userId,
            caseId,
            docType,
            storageKey: `mock://docs/${docType}/${userId}/${Date.now()}`,
          });
        }
      }
      const decided = await api.decideKyc(userId, caseId);
      setTier(decided.kycTier);
      setCaseStatus(decided.case.status);
      setNote(`Approved to ${decided.kycTier}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "KYC submit failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="shell">
      <AppNav country={country} />
      <section className="rise stack">
        <PageHeader
          title="Identity verification"
          subtitle={
            country === "NG"
              ? "Nigeria L1 uses NIN/BVN + government ID + liveness. L2 adds proof of address."
              : "Ghana L1 prefers Ghana Card + liveness. L2 adds proof of address."
          }
          country={country}
        />

        {loading ? <LoadingBlock label="Loading KYC status…" /> : null}

        {!loading ? (
          <div className="panel stack">
            <div className="row">
              <strong>Current tier</strong>
              <span className="badge">{tier}</span>
            </div>
            {tier !== "L0" ? <SuccessMark label={`Verified ${tier}`} /> : null}
            {caseStatus ? (
              <div className="row">
                <span className="muted">Latest case</span>
                <span>{caseStatus}</span>
              </div>
            ) : (
              <EmptyState
                title="No KYC case yet"
                detail="Start L1 to unlock cards and higher limits."
              />
            )}
            {docs.length > 0 ? (
              <div>
                <p className="muted" style={{ margin: "0 0 0.5rem" }}>
                  Required documents
                </p>
                <ul style={{ margin: 0, paddingLeft: "1.1rem" }}>
                  {docs.map((d) => (
                    <li key={d}>
                      {d.replaceAll("_", " ")}
                      {submitted.includes(d) ? " ✓" : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {note ? <StatusMessage kind="info">{note}</StatusMessage> : null}
            <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
              <button className="btn" type="button" disabled={pending} onClick={() => void start("L1")}>
                Start L1
              </button>
              <button
                className="btn btn-ghost"
                type="button"
                disabled={pending}
                onClick={() => void start("L2")}
              >
                Start L2
              </button>
              {caseId && caseStatus === "PENDING" ? (
                <button
                  className="btn"
                  type="button"
                  disabled={pending}
                  onClick={() => void uploadAll()}
                >
                  {pending ? "Submitting…" : "Upload docs + auto-approve"}
                </button>
              ) : null}
            </div>
            <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
              Mock vendor stores encrypted object keys only — never send IDs over social DMs.
            </p>
          </div>
        ) : null}

        {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      </section>
    </main>
  );
}
