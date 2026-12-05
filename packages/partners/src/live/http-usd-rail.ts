import { createHmac, timingSafeEqual } from "node:crypto";
import { UsdRailBaseAdapter } from "../usd/adapter.js";
import type {
  CreateUsdReceiveAccountInput,
  CreditUsdInboundInput,
  CreditUsdInboundResult,
  UsdReceiveAccountResult,
  VerifyUsdWebhookInput,
} from "../usd/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

/**
 * Generic USD receive-rail HTTP client (ACH/wire/Swift sponsor bank).
 * Env: USD_RAIL_BASE_URL, USD_RAIL_API_KEY; optional USD_RAIL_PROVIDER_NAME.
 */
export class HttpUsdRailAdapter extends UsdRailBaseAdapter {
  readonly provider =
    process.env.USD_RAIL_PROVIDER_NAME?.trim() || "usd-rail-http";
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor() {
    super();
    this.baseUrl = requireEnv("USD_RAIL_BASE_URL").replace(/\/$/, "");
    this.apiKey = requireEnv("USD_RAIL_API_KEY");
  }

  private headers(idempotencyKey?: string): Record<string, string> {
    const h: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    };
    if (idempotencyKey) h["Idempotency-Key"] = idempotencyKey;
    return h;
  }

  async createReceiveAccount(
    input: CreateUsdReceiveAccountInput,
  ): Promise<UsdReceiveAccountResult> {
    const body = await partnerFetchJson<{
      providerRef?: string;
      id?: string;
      accountNumber: string;
      routingNumber: string;
      bankName: string;
      accountName?: string;
      swiftCode?: string;
    }>(`${this.baseUrl}/v1/receive-accounts`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        userId: input.userId,
        accountName: input.accountName,
        countryCode: input.countryCode,
      }),
    });
    return {
      provider: this.provider,
      providerRef: String(body.providerRef ?? body.id ?? input.userId),
      accountNumber: body.accountNumber,
      routingNumber: body.routingNumber,
      bankName: body.bankName,
      accountName: body.accountName || input.accountName,
      swiftCode: body.swiftCode,
      currency: "USD",
    };
  }

  async simulateInbound(
    input: CreditUsdInboundInput,
  ): Promise<CreditUsdInboundResult> {
    const body = await partnerFetchJson<{
      providerEventId?: string;
      id?: string;
      status?: string;
      amountMinor?: string | number;
    }>(`${this.baseUrl}/v1/inbound`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        providerRef: input.providerRef,
        amountMinor: input.amountMinor.toString(),
        senderName: input.senderName,
        memo: input.memo,
      }),
    });
    return {
      provider: this.provider,
      providerEventId: String(body.providerEventId ?? body.id ?? `usd-in-${input.providerRef}`),
      status: body.status === "rejected" ? "rejected" : "received",
      amountMinor: BigInt(body.amountMinor ?? input.amountMinor),
    };
  }

  override verifyWebhookSignature(input: VerifyUsdWebhookInput): boolean {
    const expected = createHmac("sha256", input.secret)
      .update(input.rawBody)
      .digest("hex");
    const provided = input.signatureHeader.replace(/^sha256=/, "").trim();
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    } catch {
      return false;
    }
  }
}
