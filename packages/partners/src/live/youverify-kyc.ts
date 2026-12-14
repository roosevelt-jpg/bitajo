import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  KycIdType,
  KycScreeningResult,
  KycVendorAdapter,
  KycVendorDecisionStatus,
  KycVendorStatusResult,
  KycVendorSubmitResult,
  MappedKycWebhook,
  ScreenKycSubjectInput,
  SubmitKycIdentityInput,
  VerifyKycWebhookInput,
} from "../kyc/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

type YouverifyEnvelope<T> = {
  success?: boolean;
  statusCode?: number;
  message?: string;
  data?: T;
};

type YouverifyIdentityData = {
  id?: string;
  status?: string;
  type?: string;
  country?: string;
  allValidationPassed?: boolean;
  dataValidation?: boolean;
  selfieValidation?: boolean;
  reason?: string | null;
  metadata?: Record<string, unknown>;
};

/**
 * Youverify KYC adapter (NG + GH identity checks).
 * Docs: https://doc.youverify.co — header auth `token: <api-key>`.
 * Env: YOUVERIFY_API_KEY (required); optional YOUVERIFY_BASE_URL, YOUVERIFY_WEBHOOK_SECRET.
 */
export class YouverifyKycAdapter implements KycVendorAdapter {
  readonly provider = "youverify";
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor() {
    this.apiKey = requireEnv("YOUVERIFY_API_KEY");
    this.baseUrl = (
      process.env.YOUVERIFY_BASE_URL?.trim() || "https://api.youverify.co"
    ).replace(/\/$/, "");
  }

  async submitIdentity(input: SubmitKycIdentityInput): Promise<KycVendorSubmitResult> {
    const path = resolveYouverifyPath(input.countryCode, input.idType);
    if (!path) {
      return {
        provider: this.provider,
        providerRef: `yv-unsupported-${input.caseId}`,
        status: "failed",
        message: `Youverify has no identity path for ${input.countryCode}/${input.idType}`,
      };
    }

    const body: Record<string, unknown> = {
      id: input.idNumber,
      isSubjectConsent: true,
      metadata: {
        requestId: input.caseId,
        userId: input.userId,
        caseId: input.caseId,
        ...(input.metadata ?? {}),
      },
    };

    if (input.countryCode === "GH" && input.idType === "GHANA_CARD") {
      body.type = process.env.YOUVERIFY_GH_VOTER_TYPE?.trim() || "new_voter_card";
    }

    const validations: Record<string, unknown> = {};
    if (input.firstName || input.lastName || input.dateOfBirth) {
      validations.data = {
        ...(input.firstName ? { firstName: input.firstName } : {}),
        ...(input.lastName ? { lastName: input.lastName } : {}),
        ...(input.dateOfBirth ? { dateOfBirth: input.dateOfBirth } : {}),
      };
    }
    if (input.selfieImageUrlOrBase64) {
      validations.selfie = { image: input.selfieImageUrlOrBase64 };
    }
    if (Object.keys(validations).length > 0) {
      body.validations = validations;
    }

    const res = await partnerFetchJson<YouverifyEnvelope<YouverifyIdentityData>>(
      `${this.baseUrl}${path}`,
      {
        method: "POST",
        headers: {
          token: this.apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      },
    );

    const data = res.data ?? {};
    const providerRef = String(data.id ?? `yv-${input.caseId}`);
    const status = mapYouverifyStatus(data.status);
    return {
      provider: this.provider,
      providerRef,
      status,
      allValidationPassed: Boolean(data.allValidationPassed ?? data.dataValidation),
      message: res.message ?? data.reason ?? undefined,
    };
  }

  /**
   * Watchlist / AML screening (Youverify Identity Screening).
   * Docs: https://doc.youverify.co — fail-closed on HTTP errors.
   */
  async screenSubject(input: ScreenKycSubjectInput): Promise<KycScreeningResult> {
    const res = await partnerFetchJson<
      YouverifyEnvelope<{
        id?: string;
        status?: string;
        isPep?: boolean;
        isSanctioned?: boolean;
        hits?: Array<{ list?: string; category?: string; name?: string; score?: number }>;
        pep?: unknown;
        sanctions?: unknown;
      }>
    >(`${this.baseUrl}/v2/api/verifications/screening`, {
      method: "POST",
      headers: {
        token: this.apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: input.query,
        type: "individual",
        isSubjectConsent: true,
        metadata: {
          caseId: input.caseId,
          userId: input.userId,
          countryCode: input.countryCode,
          email: input.email,
        },
      }),
    });
    const data = res.data ?? {};
    const hits: KycScreeningResult["hits"] = [];
    for (const hit of data.hits ?? []) {
      const cat = `${hit.list ?? ""} ${hit.category ?? ""}`.toLowerCase();
      const pep = cat.includes("pep");
      hits.push({
        listName: pep ? "YOUVERIFY_PEP" : "YOUVERIFY_SANCTIONS",
        severity: pep ? "review" : "block",
        matchData: {
          vendor: "youverify",
          list: hit.list,
          category: hit.category,
          name: hit.name,
          score: hit.score,
        },
      });
    }
    if (data.isSanctioned) {
      hits.push({
        listName: "YOUVERIFY_SANCTIONS",
        severity: "block",
        matchData: { vendor: "youverify", flag: "isSanctioned" },
      });
    }
    if (data.isPep) {
      hits.push({
        listName: "YOUVERIFY_PEP",
        severity: "review",
        matchData: { vendor: "youverify", flag: "isPep" },
      });
    }
    return {
      provider: this.provider,
      providerRef: String(data.id ?? `yv-screen-${input.caseId}`),
      hits,
      message: res.message,
    };
  }

  async getStatus(providerRef: string): Promise<KycVendorStatusResult> {
    const res = await partnerFetchJson<YouverifyEnvelope<YouverifyIdentityData>>(
      `${this.baseUrl}/v2/api/identity/status/${encodeURIComponent(providerRef)}`,
      {
        method: "GET",
        headers: {
          token: this.apiKey,
          Accept: "application/json",
        },
      },
    );
    const data = res.data ?? {};
    return {
      provider: this.provider,
      providerRef: String(data.id ?? providerRef),
      status: mapYouverifyStatus(data.status),
      allValidationPassed: Boolean(data.allValidationPassed ?? data.dataValidation),
      message: res.message ?? data.reason ?? undefined,
    };
  }

  verifyWebhookSignature(input: VerifyKycWebhookInput): boolean {
    if (!input.secret) return false;
    const expected = createHmac("sha512", input.secret)
      .update(input.rawBody)
      .digest("hex");
    const provided = input.signatureHeader.trim();
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    } catch {
      return false;
    }
  }

  mapWebhook(payload: Record<string, unknown>): MappedKycWebhook | null {
    const eventType = String(payload.event ?? "");
    if (eventType && !eventType.includes("identity.verification")) {
      return null;
    }
    const data =
      payload.data && typeof payload.data === "object"
        ? (payload.data as Record<string, unknown>)
        : {};
    const providerRef = String(data.id ?? "");
    if (!providerRef) return null;
    const meta =
      data.metadata && typeof data.metadata === "object"
        ? (data.metadata as Record<string, unknown>)
        : {};
    return {
      providerEventId: String(
        payload.id ?? `${eventType || "identity.verification.completed"}:${providerRef}`,
      ),
      providerRef,
      status: mapYouverifyStatus(String(data.status ?? "pending")),
      caseId: meta.caseId ? String(meta.caseId) : meta.requestId ? String(meta.requestId) : undefined,
      allValidationPassed: Boolean(data.allValidationPassed ?? data.dataValidation),
      eventType: eventType || "identity.verification.completed",
    };
  }
}

function mapYouverifyStatus(raw: string | undefined): KycVendorDecisionStatus {
  const s = (raw ?? "pending").toLowerCase();
  if (s === "found") return "found";
  if (s === "not_found") return "not_found";
  if (s === "failed") return "failed";
  if (s === "pending") return "pending";
  return "needs_review";
}

function resolveYouverifyPath(
  country: "NG" | "GH",
  idType: KycIdType,
): string | null {
  if (country === "NG") {
    if (idType === "NIN") return "/v2/api/identity/ng/nin";
    if (idType === "BVN") return "/v2/api/identity/ng/bvn";
    if (idType === "PASSPORT" || idType === "GOV_ID") {
      return "/v2/api/identity/ng/passport";
    }
    return null;
  }
  if (idType === "GHANA_CARD") return "/v2/api/identity/gh/voter";
  if (idType === "SSNIT") return "/v2/api/identity/gh/ssnit";
  if (idType === "PASSPORT" || idType === "GOV_ID") {
    return "/v2/api/identity/gh/passport";
  }
  return null;
}
