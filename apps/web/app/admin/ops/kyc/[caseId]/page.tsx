"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminChrome } from "@/components/admin/AdminChrome";
import { api } from "@/lib/api";
import { LoadingBlock, StatusMessage, SuccessMark } from "@/components/ui";

export default function AdminKycReviewPage() {
  const params = useParams<{ caseId: string }>();
  const router = useRouter();
  const caseId = params.caseId;
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [data, setData] = useState<Awaited<ReturnType<typeof api.opsKycCase>> | null>(null);

  useEffect(() => {
    if (!caseId) return;
    void api
      .opsKycCase(caseId)
      .then((r) => setData(r))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => setLoading(false));
  }, [caseId]);

  async function review(decision: "APPROVE" | "REJECT") {
    if (!caseId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.opsKycReview(caseId, { decision, note: note || undefined });
      setMessage(`${decision} · ${res.case.status}${res.kycTier ? ` · tier ${res.kycTier}` : ""}`);
      setTimeout(() => router.push("/admin/ops/kyc"), 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed");
    } finally {
      setBusy(false);
    }
  }

  const kycCase = data?.case;

  return (
    <AdminChrome
      title={kycCase ? `${kycCase.user.email} · ${kycCase.tierTarget}` : "KYC review"}
      subtitle={
        kycCase
          ? `Status ${kycCase.status} · submitted ${new Date(kycCase.createdAt).toLocaleString()}`
          : "Staff review (ops ANALYST+)"
      }
      active="/admin/ops/kyc"
    >
      <Link href="/admin/ops/kyc" className="backlink">
        ← KYC queue
      </Link>

      {loading ? <LoadingBlock label="Loading case…" /> : null}
      {message ? <SuccessMark label={message} /> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      {kycCase && data ? (
        <div className="panel2">
          <div className="stackv">
            <div className="card">
              <h3>Applicant</h3>
              <div className="kv" style={{ marginTop: 10 }}>
                <div>
                  <span>Email</span>
                  <b>{kycCase.user.email}</b>
                </div>
                <div>
                  <span>Phone</span>
                  <b>{kycCase.user.phone}</b>
                </div>
                <div>
                  <span>Country</span>
                  <b>{kycCase.countryCode}</b>
                </div>
                <div>
                  <span>Current tier</span>
                  <b>{kycCase.user.kycTier}</b>
                </div>
                <div>
                  <span>Target</span>
                  <b>{kycCase.tierTarget}</b>
                </div>
              </div>
            </div>
            <div className="card">
              <h3>Documents</h3>
              <div className="list" style={{ marginTop: 8 }}>
                {data.requiredDocs.map((doc) => {
                  const have = kycCase.documents.find((d) => d.docType === doc);
                  return (
                    <div key={doc} className="li">
                      <span className={`pill${have ? " up" : ""}`}>{have ? "In" : "Missing"}</span>
                      <div className="grow">
                        <div className="t">{doc}</div>
                        <div className="s">{have?.storageKey ?? "—"}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="stackv">
            <div className="card">
              <h3>Screening</h3>
              <div className="list" style={{ marginTop: 8 }}>
                {kycCase.hits.length === 0 ? (
                  <div className="li">
                    <span className="pill up">Clear</span>
                    <div className="grow">No open hits</div>
                  </div>
                ) : (
                  kycCase.hits.map((h) => (
                    <div key={h.id} className="li">
                      <span className={`pill${h.cleared ? " up" : ""}`}>
                        {h.cleared ? "Cleared" : "Open"}
                      </span>
                      <div className="grow">
                        <div className="t">{h.listName}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="card stackv">
              <h3>Reviewer note</h3>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Why you approved or rejected"
              />
              <div className="row">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy || kycCase.status === "APPROVED" || kycCase.status === "REJECTED"}
                  onClick={() => void review("REJECT")}
                >
                  Reject
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy || kycCase.status === "APPROVED" || kycCase.status === "REJECTED"}
                  onClick={() => void review("APPROVE")}
                >
                  Approve
                </button>
              </div>
              <p className="note">
                Uses <code>/ops/kyc/cases/:id/review</code> (staff). Public{" "}
                <code>/kyc/decide</code> left unchanged (CRY-27).
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </AdminChrome>
  );
}
