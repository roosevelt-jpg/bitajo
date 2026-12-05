import type { CryptoAsset } from "@bitajo/shared";

export interface CreateDepositAddressInput {
  userId: string;
  assetCode: CryptoAsset;
  network: string;
}

export interface DepositAddressResult {
  provider: string;
  address: string;
  network: string;
  memo?: string;
  providerRef: string;
}

export interface InitiateCryptoWithdrawInput {
  idempotencyKey: string;
  assetCode: CryptoAsset;
  network: string;
  amountMinor: bigint;
  destinationAddress: string;
  memo?: string;
}

export interface CryptoWithdrawResult {
  provider: string;
  providerRef: string;
  status: "submitted" | "pending_approval" | "failed";
  message?: string;
}

export interface VerifyCustodianWebhookInput {
  rawBody: string;
  signatureHeader: string;
  secret: string;
}

/**
 * Omnibus custodian adapter (Fireblocks/BitGo-class).
 * Bitajo does not home-roll private keys — custody stays with qualified partner.
 */
export interface CustodianAdapter {
  readonly provider: string;
  createDepositAddress(input: CreateDepositAddressInput): Promise<DepositAddressResult>;
  initiateWithdraw(input: InitiateCryptoWithdrawInput): Promise<CryptoWithdrawResult>;
  verifyWebhookSignature(input: VerifyCustodianWebhookInput): boolean;
}
