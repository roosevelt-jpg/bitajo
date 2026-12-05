import type { ExpansionCountry, ExpansionFiatAsset } from "@bitajo/shared";

export interface CreateExpansionVaInput {
  userId: string;
  countryCode: ExpansionCountry;
  assetCode: ExpansionFiatAsset;
  accountName: string;
}

export interface ExpansionVaResult {
  provider: string;
  accountNumber: string;
  bankName: string;
  accountName: string;
  providerRef: string;
  currency: ExpansionFiatAsset;
}

export interface ExpansionNameEnquiryInput {
  countryCode: ExpansionCountry;
  bankCode: string;
  accountNumber: string;
}

export interface ExpansionNameEnquiryResult {
  accountName: string;
  bankCode: string;
  accountNumber: string;
  matched: boolean;
}

export interface ExpansionPayoutInput {
  idempotencyKey: string;
  countryCode: ExpansionCountry;
  assetCode: ExpansionFiatAsset;
  amountMinor: bigint;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  narration: string;
}

export interface ExpansionPayoutResult {
  provider: string;
  providerRef: string;
  status: "submitted" | "failed" | "corridor_disabled";
  message?: string;
}

/** Phase 4 expansion fiat rail — scaffolded; live only when corridor flag on */
export interface ExpansionCorridorAdapter {
  readonly provider: string;
  readonly countryCode: ExpansionCountry;
  readonly assetCode: ExpansionFiatAsset;
  createVirtualAccount(input: CreateExpansionVaInput): Promise<ExpansionVaResult>;
  nameEnquiry(input: ExpansionNameEnquiryInput): Promise<ExpansionNameEnquiryResult>;
  initiatePayout(input: ExpansionPayoutInput): Promise<ExpansionPayoutResult>;
}
