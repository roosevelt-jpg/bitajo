import type {
  KycVendorAdapter,
  KycVendorStatusResult,
  KycVendorSubmitResult,
  MappedKycWebhook,
  SubmitKycIdentityInput,
  VerifyKycWebhookInput,
} from "../kyc/types.js";

/**
 * Local KYC vendor stub — accepts any ID, returns pending for staff review.
 * Deterministic reject when idNumber contains "deny" / "fail".
 */
export class MockKycVendorAdapter implements KycVendorAdapter {
  readonly provider = "mock-kyc";

  async submitIdentity(input: SubmitKycIdentityInput): Promise<KycVendorSubmitResult> {
    const ref = `mock-kyc-${input.caseId}-${input.idType}`;
    if (/deny|fail|invalid/i.test(input.idNumber)) {
      return {
        provider: this.provider,
        providerRef: ref,
        status: "not_found",
        allValidationPassed: false,
        message: "Mock vendor: ID not found",
      };
    }
    if (/review|pep/i.test(input.idNumber)) {
      return {
        provider: this.provider,
        providerRef: ref,
        status: "needs_review",
        allValidationPassed: false,
        message: "Mock vendor: manual review",
      };
    }
    return {
      provider: this.provider,
      providerRef: ref,
      status: "pending",
      allValidationPassed: true,
      message: "Mock vendor: awaiting staff review",
    };
  }

  async getStatus(providerRef: string): Promise<KycVendorStatusResult> {
    return {
      provider: this.provider,
      providerRef,
      status: "pending",
      allValidationPassed: true,
      message: "Mock vendor status",
    };
  }

  verifyWebhookSignature(_input: VerifyKycWebhookInput): boolean {
    return true;
  }

  mapWebhook(payload: Record<string, unknown>): MappedKycWebhook | null {
    const eventType = String(payload.event ?? payload.type ?? "mock.kyc");
    const data =
      payload.data && typeof payload.data === "object"
        ? (payload.data as Record<string, unknown>)
        : payload;
    const providerRef = String(data.id ?? data.providerRef ?? payload.id ?? "");
    if (!providerRef) return null;
    const statusRaw = String(data.status ?? "pending").toLowerCase();
    const status =
      statusRaw === "found"
        ? "found"
        : statusRaw === "not_found"
          ? "not_found"
          : statusRaw === "failed"
            ? "failed"
            : statusRaw.includes("review")
              ? "needs_review"
              : "pending";
    return {
      providerEventId: String(payload.event_id ?? payload.id ?? providerRef),
      providerRef,
      status,
      caseId: data.caseId ? String(data.caseId) : undefined,
      allValidationPassed: Boolean(data.allValidationPassed ?? status === "found"),
      eventType,
    };
  }
}
