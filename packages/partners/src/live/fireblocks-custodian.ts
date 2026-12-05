import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  CreateDepositAddressInput,
  CryptoWithdrawResult,
  CustodianAdapter,
  DepositAddressResult,
  InitiateCryptoWithdrawInput,
  VerifyCustodianWebhookInput,
} from "../custodian/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

/**
 * Fireblocks/BitGo-style custodial HTTP client.
 * Calls a configurable base URL (CUSTODIAN_BASE_URL) — works against Fireblocks
 * REST or a compatible gateway. No private keys in Bitajo.
 *
 * Auth: CUSTODIAN_API_KEY as Bearer (or CUSTODIAN_AUTH_HEADER raw value).
 */
export class FireblocksStyleCustodianAdapter implements CustodianAdapter {
  readonly provider = process.env.CUSTODIAN_PROVIDER_NAME?.trim() || "fireblocks-http";
  private readonly baseUrl: string;
  private readonly authHeader: string;

  constructor() {
    this.baseUrl = requireEnv("CUSTODIAN_BASE_URL").replace(/\/$/, "");
    if (process.env.CUSTODIAN_AUTH_HEADER?.trim()) {
      this.authHeader = process.env.CUSTODIAN_AUTH_HEADER.trim();
    } else {
      this.authHeader = `Bearer ${requireEnv("CUSTODIAN_API_KEY")}`;
    }
  }

  private headers() {
    return {
      Authorization: this.authHeader,
      "Content-Type": "application/json",
      "X-Bitajo-Idempotency": "true",
    };
  }

  async createDepositAddress(
    input: CreateDepositAddressInput,
  ): Promise<DepositAddressResult> {
    const vaultId = process.env.CUSTODIAN_VAULT_ACCOUNT_ID ?? "0";
    const assetId = mapAssetNetwork(input.assetCode, input.network);
    const body = await partnerFetchJson<{
      address?: string;
      addressId?: string;
      tag?: string;
      id?: string;
    }>(`${this.baseUrl}/v1/vault/accounts/${vaultId}/${assetId}/addresses`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        description: `bitajo:${input.userId}`,
        customerRefId: input.userId,
      }),
    });

    const address = body.address;
    if (!address) throw new Error("Custodian returned no deposit address");
    return {
      provider: this.provider,
      address,
      network: input.network,
      memo: body.tag,
      providerRef: String(body.addressId ?? body.id ?? address),
    };
  }

  async initiateWithdraw(
    input: InitiateCryptoWithdrawInput,
  ): Promise<CryptoWithdrawResult> {
    const vaultId = process.env.CUSTODIAN_VAULT_ACCOUNT_ID ?? "0";
    const assetId = mapAssetNetwork(input.assetCode, input.network);
    try {
      const body = await partnerFetchJson<{
        id?: string;
        status?: string;
        message?: string;
      }>(`${this.baseUrl}/v1/transactions`, {
        method: "POST",
        headers: {
          ...this.headers(),
          "Idempotency-Key": input.idempotencyKey,
        },
        body: JSON.stringify({
          operation: "TRANSFER",
          assetId,
          source: { type: "VAULT_ACCOUNT", id: vaultId },
          destination: {
            type: "ONE_TIME_ADDRESS",
            oneTimeAddress: {
              address: input.destinationAddress,
              tag: input.memo,
            },
          },
          amount: minorToMajorString(input.amountMinor, input.assetCode),
          note: `bitajo:${input.idempotencyKey}`,
          externalTxId: input.idempotencyKey,
        }),
      });
      return {
        provider: this.provider,
        providerRef: String(body.id ?? input.idempotencyKey),
        status: body.status === "FAILED" ? "failed" : "submitted",
        message: body.message,
      };
    } catch (err) {
      return {
        provider: this.provider,
        providerRef: `fail-${input.idempotencyKey}`,
        status: "failed",
        message: err instanceof Error ? err.message : "withdraw failed",
      };
    }
  }

  verifyWebhookSignature(input: VerifyCustodianWebhookInput): boolean {
    const expected = createHmac("sha256", input.secret).update(input.rawBody).digest("hex");
    const provided = input.signatureHeader.replace(/^sha256=/, "").trim();
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    } catch {
      return false;
    }
  }
}

function mapAssetNetwork(asset: string, network: string): string {
  const n = network.toLowerCase();
  if (asset === "BTC") return "BTC";
  if (asset === "USDT" && (n.includes("tron") || n === "trc20")) return "USDT_TRON";
  if (asset === "USDT") return "USDT_ETH";
  if (asset === "USDC") return "USDC";
  return asset;
}

function minorToMajorString(amountMinor: bigint, asset: string): string {
  const scale = asset === "BTC" ? 8 : 6;
  const neg = amountMinor < 0n;
  const abs = neg ? -amountMinor : amountMinor;
  const s = abs.toString().padStart(scale + 1, "0");
  const whole = s.slice(0, -scale) || "0";
  const frac = s.slice(-scale);
  return `${neg ? "-" : ""}${whole}.${frac}`;
}
