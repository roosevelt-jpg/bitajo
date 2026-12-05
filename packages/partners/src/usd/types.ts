/** USD receive rail — Phase 2 partner interface (ACH/wire/Swift via sponsor bank). */

export interface CreateUsdReceiveAccountInput {
  userId: string;
  accountName: string;
  countryCode: "NG" | "GH";
}

export interface UsdReceiveAccountResult {
  provider: string;
  providerRef: string;
  accountNumber: string;
  routingNumber: string;
  bankName: string;
  accountName: string;
  swiftCode?: string;
  currency: "USD";
}

export interface CreditUsdInboundInput {
  providerRef: string;
  amountMinor: bigint;
  senderName?: string;
  memo?: string;
}

export interface CreditUsdInboundResult {
  provider: string;
  providerEventId: string;
  status: "received" | "rejected";
  amountMinor: bigint;
}

export interface VerifyUsdWebhookInput {
  rawBody: string;
  signatureHeader: string;
  secret: string;
}

export interface UsdRailAdapter {
  readonly provider: string;
  createReceiveAccount(input: CreateUsdReceiveAccountInput): Promise<UsdReceiveAccountResult>;
  /** Mock/dev helper — simulate inbound USD credit notification */
  simulateInbound?(input: CreditUsdInboundInput): Promise<CreditUsdInboundResult>;
  verifyWebhookSignature(input: VerifyUsdWebhookInput): boolean;
}
