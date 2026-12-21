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

async function readDocumentPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 1280;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function KycInner() {
  const router = useRouter();
  const params = useSearchParams();
  const onboard = params.get("onboard") === "1";
  const [country, setCountry] = useState<"NG" | "GH">("GH");
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState("L0");
  const [staffExempt, setStaffExempt] = useState(false);
  const [docs, setDocs] = useState<string[]>([]);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [caseStatus, setCaseStatus] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [idNumber, setIdNumber] = useState("");
  const [photos, setPhotos] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    const userId = loadUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [res, profile] = await Promise.all([
        api.kycStatus(userId),
        api.profile(userId).catch(() => null),
      ]);
      setCountry((res.countryCode as "NG" | "GH") || loadCountry() || "GH");
      setStaffExempt(Boolean(res.staffExempt || profile?.staffRole));
      setTier(res.staffExempt || profile?.staffRole ? "L2" : res.kycTier);
      setDocs(res.requiredDocs);
      setCaseStatus(res.latestCase?.status ?? null);
      setCaseId(res.latestCase?.id ?? null);
      setSubmitted((res.latestCase?.documents ?? []).map((d) => d.docType));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load verification");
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
      setError(err instanceof Error ? err.message : "Could not start verification");
    } finally {
      setPending(false);
    }
  }

  async function uploadAll() {
    const userId = loadUserId();
    if (!userId || !caseId) return;
    if (!idNumber.trim()) {
      setError("Enter the ID number printed on your document");
      return;
    }
    const missing = docs.filter((docType) => !photos[docType]);
    if (missing.length > 0) {
      setError("Add a photo for each required document");
      return;
    }
    setPending(true);
    setError(null);
    try {
      for (const docType of docs) {
        if (docType === "SELFIE_LIVENESS") {
          await api.submitKycLiveness({
            userId,
            caseId,
            selfieStorageKey: photos[docType],
          });
        } else {
          await api.submitKycDoc({
            userId,
            caseId,
            docType,
            storageKey: photos[docType],
            idNumber: idNumber.trim(),
          });
        }
      }
      const submittedCase = await api.submitKycForReview(userId, caseId);
      setTier(submittedCase.kycTier);
      setCaseStatus(submittedCase.case.status);
      setNote(
        submittedCase.case.status === "NEEDS_REVIEW"
          ? "Submitted. We need a closer look and will update you here."
          : "Submitted. We will review your documents and update you here.",
      );
      await refresh();
      if (onboard) router.push("/onboarding/welcome");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit verification");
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
            ? "In Nigeria, use your NIN or BVN, a government ID, and a selfie."
            : "In Ghana, use your Ghana Card, a government ID, and a selfie."}
        </p>
      </div>

      {loading ? <LoadingBlock label="Loading verification status…" /> : null}

      {!loading && staffExempt ? (
        <div className="card stackv">
          <SuccessMark label="Staff account" />
          <p className="muted" style={{ margin: 0 }}>
            Staff accounts already have full limits. Identity checks are not required.
          </p>
          <Link href="/home" className="btn btn-primary">
            Back to home
          </Link>
        </div>
      ) : null}

      {!loading && !staffExempt ? (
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
                <div className="t">Tier 2: Verified</div>
                <div className="s">
                  {country === "NG" ? "BVN or NIN, ID, selfie" : "Ghana Card, ID, selfie"}
                </div>
              </div>
              <span className={`pill${tier === "L0" ? " brand" : " up"}`}>
                {tier === "L0" ? "Next" : "Done"}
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

          {tier !== "L0" ? <SuccessMark label="Identity verified" /> : null}
          {caseStatus ? (
            <div className="row between">
              <span className="muted">Latest case</span>
              <span>{caseStatus}</span>
            </div>
          ) : (
            <EmptyState title="Verification not started" detail="Verify your identity to unlock cards and higher limits." />
          )}

          <div className="grid2" style={{ gap: 14, alignItems: "center" }}>
            <IdDocSample />
            <SelfieSample />
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            A good photo is flat, in focus, with all corners showing and no glare. Selfie: look straight, then turn as prompted.
          </p>

          {docs.length > 0 ? (
            <div className="card soft stack">
              <p className="muted" style={{ margin: 0 }}>
                Required documents
              </p>
              <label className="stack" style={{ gap: "0.35rem" }}>
                <span className="muted">ID number</span>
                <input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} />
              </label>
              {docs.map((d) => (
                <label key={d} className="stack" style={{ gap: "0.35rem" }}>
                  <span className="muted">
                    {d.replaceAll("_", " ")}
                    {submitted.includes(d) || photos[d] ? " · photo added" : ""}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      void readDocumentPhoto(file)
                        .then((photo) => setPhotos((prev) => ({ ...prev, [d]: photo })))
                        .catch(() => setError("Could not read that photo"));
                    }}
                  />
                </label>
              ))}
            </div>
          ) : null}

          {note ? <StatusMessage kind="info">{note}</StatusMessage> : null}

          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            <button className="btn btn-primary" type="button" disabled={pending} onClick={() => void start("L1")}>
              {t("kyc.overview.start")}
            </button>
            <button className="btn btn-ghost" type="button" disabled={pending} onClick={() => void start("L2")}>
              Verify with ID and selfie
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
            We review your documents before raising your limits. Do not send ID photos over social messages.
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
    <Suspense fallback={<LoadingBlock label="Loading verification…" />}>
      <KycInner />
    </Suspense>
  );
}
