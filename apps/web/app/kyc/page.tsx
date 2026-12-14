"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AuthShell } from "@/components/auth/AuthShell";
import { loadCountry } from "@/lib/country";
import { api, loadUserId } from "@/lib/api";
import { EmptyState, LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { t } from "@/lib/cms/ui-strings";
import { IdDocSample, SelfieSample } from "@/components/kyc/KycSampleVisuals";

function KycInner() {
  const router = useRouter();
  const params = useSearchParams();
  const onboard = params.get("onboard") === "1";
  const [country, setCountry] = useState<"NG" | "GH">("GH");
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
      setCountry((res.countryCode as "NG" | "GH") || loadCountry() || "GH");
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
      const submittedCase = await api.submitKycForReview(userId, caseId);
      setTier(submittedCase.kycTier);
      setCaseStatus(submittedCase.case.status);
      setNote(
        submittedCase.case.status === "NEEDS_REVIEW"
          ? "Submitted — screening flagged for staff review."
          : "Submitted — waiting for staff approval in the ops KYC queue.",
      );
      await refresh();
      if (onboard) router.push("/onboarding/welcome");
    } catch (err) {
      setError(err instanceof Error ? err.message : "KYC submit failed");
    } finally {
      setPending(false);
    }
  }

  const body = (
    <div className={onboard ? "formbox" : "stackv"} style={onboard ? undefined : { gap: 18, maxWidth: 640 }}>
      {onboard ? <div className="progress"><i style={{ width: "85%" }} /></div> : null}
      <div>
        <h2>{t("kyc.overview.title")}</h2>
        <p className="muted" style={{ marginTop: 6 }}>
          {t("kyc.overview.lead")}{" "}
          {country === "NG"
            ? "Nigeria L1 uses NIN/BVN + government ID + liveness."
            : "Ghana L1 prefers Ghana Card + liveness."}
        </p>
      </div>

      {loading ? <LoadingBlock label="Loading KYC status…" /> : null}

      {!loading ? (
        <>
          <div className="list card">
            <div className="li">
              <span className="stamp" style={{ width: 40, height: 40 }}>
                <Icon name="check" />
              </span>
              <div className="grow">
                <div className="t">Tier 1: Basic</div>
                <div className="s">Email, phone, PIN</div>
              </div>
              <span className="pill up">Done</span>
            </div>
            <div className="li">
              <span className="avatar">
                <Icon name="id" />
              </span>
              <div className="grow">
                <div className="t">Tier 2: Verified · {tier}</div>
                <div className="s">
                  {country === "NG" ? "BVN or NIN, ID, selfie" : "Ghana Card, ID, selfie"}
                </div>
              </div>
              <span className={`pill${tier === "L0" ? " brand" : " up"}`}>
                {tier === "L0" ? "Next" : tier}
              </span>
            </div>
            <div className="li">
              <span className="avatar">
                <Icon name="home" />
              </span>
              <div className="grow">
                <div className="t">Tier 3: Pro</div>
                <div className="s">Proof of address</div>
              </div>
              <span className="pill">Later</span>
            </div>
          </div>

          {tier !== "L0" ? <SuccessMark label={`Verified ${tier}`} /> : null}
          {caseStatus ? (
            <div className="row between">
              <span className="muted">Latest case</span>
              <span>{caseStatus}</span>
            </div>
          ) : (
            <EmptyState title="No KYC case yet" detail="Start L1 to unlock cards and higher limits." />
          )}

          <div className="grid2" style={{ gap: 14, alignItems: "center" }}>
            <IdDocSample />
            <SelfieSample />
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            A good photo is flat, in focus, with all corners showing and no glare. Selfie: look straight, then turn as prompted.
          </p>

          {docs.length > 0 ? (
            <div className="card soft">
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

          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            <button className="btn btn-primary" type="button" disabled={pending} onClick={() => void start("L1")}>
              {t("kyc.overview.start")} (L1)
            </button>
            <button className="btn btn-ghost" type="button" disabled={pending} onClick={() => void start("L2")}>
              Start L2
            </button>
            {caseId && (caseStatus === "PENDING" || caseStatus === "NEEDS_REVIEW") ? (
              <button className="btn btn-lime" type="button" disabled={pending} onClick={() => void uploadAll()}>
                {pending ? "Submitting…" : "Upload docs + submit for review"}
              </button>
            ) : null}
          </div>

          {onboard ? (
            <Link href="/onboarding/welcome" className="btn btn-ghost btn-block">
              {t("kyc.overview.skip")}
            </Link>
          ) : null}

          <p className="note">
            Approval is staff-only (ops KYC queue). Document keys are mock storage references —
            never send IDs over social DMs.
          </p>
        </>
      ) : null}

      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
    </div>
  );

  if (onboard) return <AuthShell>{body}</AuthShell>;
  return <AppShell country={country}>{body}</AppShell>;
}

export default function KycPage() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading KYC…" />}>
      <KycInner />
    </Suspense>
  );
}
