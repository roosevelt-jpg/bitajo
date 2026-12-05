import type { ExpansionCountry, ExpansionFiatAsset } from "@bitajo/shared";
import { EXPANSION_HOME_FIAT } from "@bitajo/shared";
import type {
  CreateExpansionVaInput,
  ExpansionCorridorAdapter,
  ExpansionNameEnquiryInput,
  ExpansionNameEnquiryResult,
  ExpansionPayoutInput,
  ExpansionPayoutResult,
  ExpansionVaResult,
} from "../corridors/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

/**
 * Generic expansion-corridor fiat HTTP client (KES/ZAR/UGX/RWF).
 * Env: EXPANSION_BASE_URL, EXPANSION_API_KEY.
 */
export class HttpExpansionCorridorAdapter implements ExpansionCorridorAdapter {
  readonly provider: string;
  readonly countryCode: ExpansionCountry;
  readonly assetCode: ExpansionFiatAsset;
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(countryCode: ExpansionCountry) {
    this.countryCode = countryCode;
    this.assetCode = EXPANSION_HOME_FIAT[countryCode];
    this.provider =
      process.env.EXPANSION_PROVIDER_NAME?.trim() ||
      `expansion-${countryCode.toLowerCase()}-http`;
    this.baseUrl = requireEnv("EXPANSION_BASE_URL").replace(/\/$/, "");
    this.apiKey = requireEnv("EXPANSION_API_KEY");
  }

  private headers(idempotencyKey?: string): Record<string, string> {
    const h: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    };
    if (idempotencyKey) h["Idempotency-Key"] = idempotencyKey;
    return h;
  }

  async createVirtualAccount(input: CreateExpansionVaInput): Promise<ExpansionVaResult> {
    const body = await partnerFetchJson<{
      providerRef?: string;
      id?: string;
      accountNumber: string;
      bankName: string;
      accountName?: string;
      currency?: ExpansionFiatAsset;
    }>(`${this.baseUrl}/v1/virtual-accounts`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        userId: input.userId,
        countryCode: input.countryCode,
        assetCode: input.assetCode,
        accountName: input.accountName,
      }),
    });
    return {
      provider: this.provider,
      accountNumber: body.accountNumber,
      bankName: body.bankName,
      accountName: body.accountName || input.accountName,
      providerRef: String(body.providerRef ?? body.id ?? `${this.countryCode}-va-${input.userId}`),
      currency: body.currency ?? this.assetCode,
    };
  }

  async nameEnquiry(
    input: ExpansionNameEnquiryInput,
  ): Promise<ExpansionNameEnquiryResult> {
    const qs = new URLSearchParams({
      countryCode: input.countryCode,
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
    });
    const body = await partnerFetchJson<{
      accountName?: string;
      bankCode?: string;
      accountNumber?: string;
      matched?: boolean;
    }>(`${this.baseUrl}/v1/name-enquiry?${qs}`, {
      method: "GET",
      headers: this.headers(),
    });
    return {
      accountName: body.accountName ?? "",
      bankCode: body.bankCode ?? input.bankCode,
      accountNumber: body.accountNumber ?? input.accountNumber,
      matched: Boolean(body.matched && body.accountName),
    };
  }

  async initiatePayout(input: ExpansionPayoutInput): Promise<ExpansionPayoutResult> {
    try {
      const body = await partnerFetchJson<{
        providerRef?: string;
        id?: string;
        status?: string;
        message?: string;
      }>(`${this.baseUrl}/v1/payouts`, {
        method: "POST",
        headers: this.headers(input.idempotencyKey),
        body: JSON.stringify({
          idempotencyKey: input.idempotencyKey,
          countryCode: input.countryCode,
          assetCode: input.assetCode,
          amountMinor: input.amountMinor.toString(),
          bankCode: input.bankCode,
          accountNumber: input.accountNumber,
          accountName: input.accountName,
          narration: input.narration,
        }),
      });
      const status = body.status;
      return {
        provider: this.provider,
        providerRef: String(body.providerRef ?? body.id ?? input.idempotencyKey),
        status:
          status === "failed" || status === "corridor_disabled"
            ? status
            : "submitted",
        message: body.message,
      };
    } catch (err) {
      return {
        provider: this.provider,
        providerRef: `fail-${input.idempotencyKey}`,
        status: "failed",
        message: err instanceof Error ? err.message : "payout failed",
      };
    }
  }
}
