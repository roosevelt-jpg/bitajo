import type { LaunchCountry } from "@bitajo/shared";

/** Identity doc types Bitajo collects; mapped to Youverify endpoints. */
export type KycIdType =
  | "NIN"
  | "BVN"
  | "GHANA_CARD"
  | "SSNIT"
  | "GOV_ID"
  | "PASSPORT"
  | "SELFIE_LIVENESS"
  | "PROOF_OF_ADDRESS";

export type KycVendorDecisionStatus =
  | "pending"
  | "found"
  | "not_found"
  | "failed"
  | "needs_review";

export interface SubmitKycIdentityInput {
  caseId: string;
  userId: string;
  countryCode: LaunchCountry;
  idType: KycIdType;
  /** Government ID number (NIN/BVN/Ghana Card/SSNIT) — never log. */
  idNumber: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  /** Selfie URL or base64 for facial match (Youverify validations.selfie.image). */
  selfieImageUrlOrBase64?: string;
  metadata?: Record<string, unknown>;
}

export interface KycVendorSubmitResult {
  provider: string;
  providerRef: string;
  status: KycVendorDecisionStatus;
  allValidationPassed?: boolean;
  message?: string;
}

export interface KycVendorStatusResult {
  provider: string;
  providerRef: string;
  status: KycVendorDecisionStatus;
  allValidationPassed?: boolean;
  message?: string;
}

export interface VerifyKycWebhookInput {
  rawBody: string;
  signatureHeader: string;
  secret: string;
}

export interface MappedKycWebhook {
  providerEventId: string;
  providerRef: string;
  status: KycVendorDecisionStatus;
  caseId?: string;
  allValidationPassed?: boolean;
  eventType: string;
}

export interface ScreenKycSubjectInput {
  caseId: string;
  userId: string;
  countryCode: string;
  query: string;
  email?: string;
  phone?: string;
}

export interface KycScreeningHit {
  listName: string;
  severity: "block" | "review";
  matchData: Record<string, unknown>;
}

export interface KycScreeningResult {
  provider: string;
  providerRef: string;
  hits: KycScreeningHit[];
  message?: string;
}

/**
 * KYC / identity vendor (Youverify-class).
 * Live mode fails closed without secrets; mock keeps local screening lists.
 */
export interface KycVendorAdapter {
  readonly provider: string;
  submitIdentity(input: SubmitKycIdentityInput): Promise<KycVendorSubmitResult>;
  getStatus(providerRef: string): Promise<KycVendorStatusResult>;
  screenSubject(input: ScreenKycSubjectInput): Promise<KycScreeningResult>;
  verifyWebhookSignature(input: VerifyKycWebhookInput): boolean;
  mapWebhook(payload: Record<string, unknown>): MappedKycWebhook | null;
}
