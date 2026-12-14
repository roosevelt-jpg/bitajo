import {
  createHash,
  createHmac,
  createSign,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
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
 * Fireblocks custodian adapter (deposit addresses + withdraw).
 *
 * Auth modes (fail-closed without secrets):
 * 1. **Native Fireblocks JWT** — `FIREBLOCKS_API_KEY` + `FIREBLOCKS_SECRET_KEY` (RSA PEM)
 *    Optional `FIREBLOCKS_BASE_URL` (default `https://sandbox-api.fireblocks.io`)
 * 2. **HTTP gateway** — `CUSTODIAN_BASE_URL` + (`CUSTODIAN_API_KEY` | `CUSTODIAN_AUTH_HEADER`)
 *    for a Fireblocks-compatible proxy (Bearer).
 *
 * Docs: https://developers.fireblocks.com/reference/signing-a-request-jwt-structure
 */
export class FireblocksStyleCustodianAdapter implements CustodianAdapter {
  readonly provider =
    process.env.CUSTODIAN_PROVIDER_NAME?.trim() ||
    process.env.FIREBLOCKS_PROVIDER_NAME?.trim() ||
    "fireblocks";
  private readonly baseUrl: string;
  private readonly mode: "jwt" | "gateway";
  private readonly apiKey?: string;
  private readonly secretPem?: string;
  private readonly gatewayAuthHeader?: string;

  constructor() {
    const fbKey = process.env.FIREBLOCKS_API_KEY?.trim();
    const fbSecret = (
      process.env.FIREBLOCKS_SECRET_KEY ?? process.env.FIREBLOCKS_PRIVATE_KEY ?? ""
    )
      .trim()
      .replace(/\\n/g, "\n");

    if (fbKey && fbSecret) {
      this.mode = "jwt";
      this.apiKey = fbKey;
      this.secretPem = fbSecret;
      this.baseUrl = (
        process.env.FIREBLOCKS_BASE_URL?.trim() ||
        process.env.CUSTODIAN_BASE_URL?.trim() ||
        "https://sandbox-api.fireblocks.io"
      ).replace(/\/$/, "");
      return;
    }

    const gatewayBase = process.env.CUSTODIAN_BASE_URL?.trim();
    if (gatewayBase) {
      this.mode = "gateway";
      this.baseUrl = gatewayBase.replace(/\/$/, "");
      if (process.env.CUSTODIAN_AUTH_HEADER?.trim()) {
        this.gatewayAuthHeader = process.env.CUSTODIAN_AUTH_HEADER.trim();
      } else {
        this.gatewayAuthHeader = `Bearer ${requireEnv("CUSTODIAN_API_KEY")}`;
      }
      return;
    }

    throw new Error(
      "Missing required env for live custodian: set FIREBLOCKS_API_KEY + FIREBLOCKS_SECRET_KEY, or CUSTODIAN_BASE_URL + CUSTODIAN_API_KEY",
    );
  }

  private vaultId(): string {
    return (
      process.env.FIREBLOCKS_VAULT_ACCOUNT_ID?.trim() ||
      process.env.CUSTODIAN_VAULT_ACCOUNT_ID?.trim() ||
      "0"
    );
  }

  private async request<T>(
    method: string,
    path: string,
    bodyObj?: Record<string, unknown>,
    extraHeaders?: Record<string, string>,
  ): Promise<T> {
    const body = bodyObj ? JSON.stringify(bodyObj) : "";
    const urlPath = path.startsWith("/") ? path : `/${path}`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(extraHeaders ?? {}),
    };

    if (this.mode === "jwt") {
      const jwt = signFireblocksJwt({
        apiKey: this.apiKey!,
        secretPem: this.secretPem!,
        uriPath: urlPath,
        body,
      });
      headers.Authorization = `Bearer ${jwt}`;
      headers["X-API-Key"] = this.apiKey!;
    } else {
      headers.Authorization = this.gatewayAuthHeader!;
      headers["X-Bitajo-Idempotency"] = "true";
    }

    return partnerFetchJson<T>(`${this.baseUrl}${urlPath}`, {
      method,
      headers,
      body: body || undefined,
    });
  }

  async createDepositAddress(
    input: CreateDepositAddressInput,
  ): Promise<DepositAddressResult> {
    const vaultId = this.vaultId();
    const assetId = mapAssetNetwork(input.assetCode, input.network);
    const description = `bitajo:${input.userId}`;
    const customerRefId = input.userId;

    // Account-based assets: create vault wallet (returns address).
    // UTXO / tag assets: create additional deposit address.
    if (isAccountBased(assetId)) {
      const body = await this.request<{
        address?: string;
        id?: string;
        tag?: string;
      }>("POST", `/v1/vault/accounts/${vaultId}/${assetId}`, {
        description,
        customerRefId,
      });
      const address = body.address;
      if (!address) {
        // Wallet may already exist — fetch addresses
        const listed = await this.request<{
          addresses?: Array<{ address?: string; addressId?: string; tag?: string }>;
        } | Array<{ address?: string; addressId?: string; tag?: string }>>(
          "GET",
          `/v1/vault/accounts/${vaultId}/${assetId}/addresses`,
        );
        const rows = Array.isArray(listed) ? listed : (listed.addresses ?? []);
        const first = rows[0];
        if (!first?.address) throw new Error("Custodian returned no deposit address");
        return {
          provider: this.provider,
          address: first.address,
          network: input.network,
          memo: first.tag,
          providerRef: String(first.addressId ?? first.address),
        };
      }
      return {
        provider: this.provider,
        address,
        network: input.network,
        memo: body.tag,
        providerRef: String(body.id ?? address),
      };
    }

    const body = await this.request<{
      address?: string;
      addressId?: string;
      tag?: string;
      id?: string;
    }>("POST", `/v1/vault/accounts/${vaultId}/${assetId}/addresses`, {
      description,
      customerRefId,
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
    const vaultId = this.vaultId();
    const assetId = mapAssetNetwork(input.assetCode, input.network);
    try {
      const body = await this.request<{
        id?: string;
        status?: string;
        message?: string;
      }>(
        "POST",
        "/v1/transactions",
        {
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
        },
        { "Idempotency-Key": input.idempotencyKey },
      );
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
    // Fireblocks webhook JWT verification is workspace-specific; when a shared
    // HMAC secret is configured (CUSTODIAN_WEBHOOK_SECRET / FIREBLOCKS_WEBHOOK_SECRET /
    // WEBHOOK_SECRET_CRYPTO), verify sha256 hex of the raw body.
    const expected = createHmac("sha256", input.secret).update(input.rawBody).digest("hex");
    const provided = input.signatureHeader.replace(/^sha256=/i, "").trim();
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    } catch {
      return false;
    }
  }
}

/** Map Fireblocks / Bitajo webhook payloads into credit fields. */
export function mapFireblocksWebhookPayload(payload: Record<string, unknown>): {
  providerEventId: string;
  userId?: string;
  assetCode?: "BTC" | "ETH" | "USDT" | "USDC";
  amountMinor?: bigint;
  creditDeposit: boolean;
  eventType: string;
} {
  const eventType = String(
    payload.type ?? payload.eventType ?? payload.event_type ?? "TRANSACTION_STATUS_UPDATED",
  );
  const data =
    payload.data && typeof payload.data === "object"
      ? (payload.data as Record<string, unknown>)
      : payload;
  const providerEventId = String(
    data.id ?? payload.id ?? payload.event_id ?? `fb-${Date.now()}`,
  );
  const status = String(data.status ?? "").toUpperCase();
  const creditDeposit =
    eventType.includes("TRANSACTION") &&
    (status === "COMPLETED" || status === "CONFIRMED");

  const assetId = String(data.assetId ?? data.asset_id ?? "").toUpperCase();
  let assetCode: "BTC" | "ETH" | "USDT" | "USDC" | undefined;
  if (assetId.startsWith("BTC")) assetCode = "BTC";
  else if (assetId === "ETH" || assetId.startsWith("ETH")) assetCode = "ETH";
  else if (assetId.includes("USDC")) assetCode = "USDC";
  else if (assetId.includes("USDT")) assetCode = "USDT";

  const amountMajor = data.amount ?? data.netAmount ?? data.amountUSD;
  const amountMinor =
    amountMajor !== undefined && assetCode
      ? majorToMinor(String(amountMajor), assetCode)
      : undefined;

  const userId = String(
    data.customerRefId ??
      data.customer_ref_id ??
      payload.user_id ??
      payload.userId ??
      "",
  ) || undefined;

  return { providerEventId, userId, assetCode, amountMinor, creditDeposit, eventType };
}

function signFireblocksJwt(input: {
  apiKey: string;
  secretPem: string;
  uriPath: string;
  body: string;
}): string {
  const header = { alg: "RS256", typ: "JWT" };
  const iat = Math.floor(Date.now() / 1000);
  const payload = {
    uri: input.uriPath,
    nonce: randomUUID(),
    iat,
    exp: iat + 25,
    sub: input.apiKey,
    bodyHash: createHash("sha256").update(input.body || "").digest("hex"),
  };
  const enc = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");
  const signingInput = `${enc(header)}.${enc(payload)}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const sig = signer.sign(input.secretPem, "base64url");
  return `${signingInput}.${sig}`;
}

function isAccountBased(assetId: string): boolean {
  const a = assetId.toUpperCase();
  if (a === "BTC" || a === "BTC_TEST") return false;
  return true;
}

function mapAssetNetwork(asset: string, network: string): string {
  const n = network.toLowerCase();
  if (asset === "BTC") return "BTC";
  if (asset === "ETH") return "ETH";
  if (asset === "USDT" && (n.includes("tron") || n === "trc20")) return "USDT_TRON";
  if (asset === "USDT") return "USDT_ETH";
  if (asset === "USDC") return "USDC";
  return asset;
}

function minorToMajorString(amountMinor: bigint, asset: string): string {
  const scale = asset === "BTC" || asset === "ETH" ? 8 : 6;
  const neg = amountMinor < 0n;
  const abs = neg ? -amountMinor : amountMinor;
  const s = abs.toString().padStart(scale + 1, "0");
  const whole = s.slice(0, -scale) || "0";
  const frac = s.slice(-scale);
  return `${neg ? "-" : ""}${whole}.${frac}`;
}

function majorToMinor(major: string, asset: "BTC" | "ETH" | "USDT" | "USDC"): bigint {
  const scale = asset === "BTC" || asset === "ETH" ? 8 : 6;
  const [w, f = ""] = major.split(".");
  const frac = (f + "0".repeat(scale)).slice(0, scale);
  return BigInt(`${w}${frac}`);
}
