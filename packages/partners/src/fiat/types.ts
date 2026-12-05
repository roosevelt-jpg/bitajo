import type { FiatAsset, LaunchCountry } from "@bitajo/shared";

export interface CreateVirtualAccountInput {
  userId: string;
  countryCode: LaunchCountry;
  assetCode: FiatAsset;
  accountName: string;
}

export interface VirtualAccountResult {
  provider: string;
  accountNumber: string;
  bankName: string;
  accountName: string;
  providerRef: string;
}

export interface NameEnquiryInput {
  countryCode: LaunchCountry;
  bankCode: string;
  accountNumber: string;
}

export interface NameEnquiryResult {
  accountName: string;
  bankCode: string;
  accountNumber: string;
  matched: boolean;
}

export interface InitiatePayoutInput {
  idempotencyKey: string;
  countryCode: LaunchCountry;
  assetCode: FiatAsset;
  amountMinor: bigint;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  narration: string;
}

export interface PayoutResult {
  provider: string;
  providerRef: string;
  status: "submitted" | "failed";
  message?: string;
}

export interface VerifyWebhookInput {
  rawBody: string;
  signatureHeader: string;
  secret: string;
}

/** Fiat rail adapter — NG or GH partner (Paystack-class / local BaaS) */
export interface FiatRailAdapter {
  readonly provider: string;
  readonly countryCode: LaunchCountry;
  createVirtualAccount(input: CreateVirtualAccountInput): Promise<VirtualAccountResult>;
  nameEnquiry(input: NameEnquiryInput): Promise<NameEnquiryResult>;
  initiatePayout(input: InitiatePayoutInput): Promise<PayoutResult>;
  verifyWebhookSignature(input: VerifyWebhookInput): boolean;
}
