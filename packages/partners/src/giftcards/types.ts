import type { GiftCardBrand, LaunchCountry } from "@bitajo/shared";

export type GiftCardFraudDecision = "auto_approve" | "manual_review" | "reject";

export interface SubmitGiftCardSellInput {
  userId: string;
  brand: GiftCardBrand | string;
  faceValueMinor: bigint;
  /** USD face value currency for sell quotes */
  currency: "USD";
  countryCode: LaunchCountry;
  codeOrImageRef: string;
  idempotencyKey: string;
}

export interface GiftCardSellSubmissionResult {
  provider: string;
  providerRef: string;
  fraudDecision: GiftCardFraudDecision;
  riskScore: number;
  /** Local fiat settlement amount after FX + fee (minor units) */
  settlementAsset: "NGN" | "GHS";
  settlementMinor: bigint;
  message?: string;
}

export interface GiftCardBuyStubInput {
  userId: string;
  brand: GiftCardBrand | string;
  faceValueMinor: bigint;
  countryCode: LaunchCountry;
  idempotencyKey: string;
}

export interface GiftCardBuyStubResult {
  supported: false;
  message: string;
}

export interface GiftCardProcessorAdapter {
  readonly provider: string;
  submitSell(input: SubmitGiftCardSellInput): Promise<GiftCardSellSubmissionResult>;
  /** Buy is optional Phase 2 stub — not revenue path */
  buyStub(input: GiftCardBuyStubInput): Promise<GiftCardBuyStubResult>;
}
