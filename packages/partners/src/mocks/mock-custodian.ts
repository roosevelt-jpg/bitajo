import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  CreateDepositAddressInput,
  CryptoWithdrawResult,
  CustodianAdapter,
  DepositAddressResult,
  InitiateCryptoWithdrawInput,
  VerifyCustodianWebhookInput,
} from "../custodian/types.js";

/** Omnibus custodian mock — no real keys, addresses are deterministic fixtures. */
export class MockCustodianAdapter implements CustodianAdapter {
  readonly provider = "mock-omnibus-custodian";

  async createDepositAddress(input: CreateDepositAddressInput): Promise<DepositAddressResult> {
    const slug = `${input.assetCode}-${input.network}-${input.userId}`.toLowerCase();
    const hash = createHmac("sha256", "bitajo-mock").update(slug).digest("hex").slice(0, 40);
    return {
      provider: this.provider,
      address: `0x${hash}`,
      network: input.network,
      memo: input.assetCode === "USDT" ? undefined : undefined,
      providerRef: `addr-${slug}`,
    };
  }

  async initiateWithdraw(input: InitiateCryptoWithdrawInput): Promise<CryptoWithdrawResult> {
    const needsApproval = input.amountMinor > 1_000_000_000n;
    return {
      provider: this.provider,
      providerRef: `wd-${input.idempotencyKey}`,
      status: needsApproval ? "pending_approval" : "submitted",
      message: needsApproval ? "Above mock dual-approval threshold" : undefined,
    };
  }

  verifyWebhookSignature(input: VerifyCustodianWebhookInput): boolean {
    const expected = createHmac("sha256", input.secret).update(input.rawBody).digest("hex");
    const provided = input.signatureHeader.replace(/^sha256=/, "");
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    } catch {
      return false;
    }
  }
}
