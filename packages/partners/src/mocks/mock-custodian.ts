import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  CreateDepositAddressInput,
  CryptoWithdrawResult,
  CustodianAdapter,
  DepositAddressResult,
  InitiateCryptoWithdrawInput,
  VerifyCustodianWebhookInput,
} from "../custodian/types.js";

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function base58(bytes: Buffer, length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    const byte = bytes[i % bytes.length] ?? 0;
    out += BASE58[byte % BASE58.length] ?? "1";
  }
  return out;
}

function mockDepositAddress(network: string, digest: Buffer): string {
  if (network.includes("trc") || network.includes("tron") || network === "trx") {
    return `T${base58(digest, 33)}`;
  }
  if (network.includes("btc") || network.includes("bitcoin")) {
    return `bc1${digest.toString("hex").slice(0, 38)}`;
  }
  return `0x${digest.toString("hex").slice(0, 40)}`;
}

/** Omnibus custodian mock — no real keys, addresses are deterministic fixtures. */
export class MockCustodianAdapter implements CustodianAdapter {
  readonly provider = "mock-omnibus-custodian";

  async createDepositAddress(input: CreateDepositAddressInput): Promise<DepositAddressResult> {
    const slug = `${input.assetCode}-${input.network}-${input.userId}`.toLowerCase();
    const digest = createHmac("sha256", "bitajo-mock").update(slug).digest();
    const network = input.network.trim().toLowerCase();
    return {
      provider: this.provider,
      address: mockDepositAddress(network, digest),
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
