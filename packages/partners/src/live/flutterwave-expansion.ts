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
 * Named expansion-corridor fiat — Flutterwave (KES/ZAR/UGX/RWF).
 * Env: FLUTTERWAVE_SECRET_KEY; optional FLUTTERWAVE_BASE_URL.
 */
export class FlutterwaveExpansionCorridorAdapter implements ExpansionCorridorAdapter {
  readonly provider = "flutterwave-expansion";
  readonly countryCode: ExpansionCountry;
  readonly assetCode: ExpansionFiatAsset;
  private readonly secret: string;
  private readonly baseUrl: string;

  constructor(countryCode: ExpansionCountry) {
    this.countryCode = countryCode;
    this.assetCode = EXPANSION_HOME_FIAT[countryCode];
    this.secret = requireEnv("FLUTTERWAVE_SECRET_KEY");
    this.baseUrl = (
      process.env.FLUTTERWAVE_BASE_URL?.trim() || "https://api.flutterwave.com/v3"
    ).replace(/\/$/, "");
  }

  private headers(idempotencyKey?: string): Record<string, string> {
    const h: Record<string, string> = {
      Authorization: `Bearer ${this.secret}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (idempotencyKey) h["X-Idempotency-Key"] = idempotencyKey;
    return h;
  }

  async createVirtualAccount(input: CreateExpansionVaInput): Promise<ExpansionVaResult> {
    const body = await partnerFetchJson<{
      status?: string;
      data?: {
        account_number?: string;
        bank_name?: string;
        order_ref?: string;
        flw_ref?: string;
      };
    }>(`${this.baseUrl}/virtual-account-numbers`, {
      method: "POST",
      headers: this.headers(`va-${input.userId}-${this.countryCode}`),
      body: JSON.stringify({
        email: `${input.userId}@users.bitajo.local`,
        is_permanent: true,
        tx_ref: `bj-${this.countryCode}-${input.userId}`,
        currency: this.assetCode,
        narration: input.accountName,
      }),
    });
    const data = body.data ?? {};
    return {
      provider: this.provider,
      accountNumber: String(data.account_number ?? ""),
      bankName: data.bank_name || "Flutterwave",
      accountName: input.accountName,
      providerRef: String(data.order_ref ?? data.flw_ref ?? input.userId),
      currency: this.assetCode,
    };
  }

  async nameEnquiry(
    input: ExpansionNameEnquiryInput,
  ): Promise<ExpansionNameEnquiryResult> {
    const body = await partnerFetchJson<{
      status?: string;
      data?: { account_name?: string; account_number?: string };
    }>(`${this.baseUrl}/accounts/resolve`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        account_number: input.accountNumber,
        account_bank: input.bankCode,
      }),
    });
    const name = body.data?.account_name ?? "";
    return {
      accountName: name,
      bankCode: input.bankCode,
      accountNumber: body.data?.account_number ?? input.accountNumber,
      matched: Boolean(name),
    };
  }

  async initiatePayout(input: ExpansionPayoutInput): Promise<ExpansionPayoutResult> {
    const scale = this.assetCode === "UGX" || this.assetCode === "RWF" ? 0 : 2;
    const amountMajor = Number(input.amountMinor) / 10 ** scale;
    try {
      const body = await partnerFetchJson<{
        status?: string;
        message?: string;
        data?: { id?: number | string; reference?: string; status?: string };
      }>(`${this.baseUrl}/transfers`, {
        method: "POST",
        headers: this.headers(input.idempotencyKey),
        body: JSON.stringify({
          account_bank: input.bankCode,
          account_number: input.accountNumber,
          amount: amountMajor,
          currency: input.assetCode,
          narration: input.narration ?? `Bitajo ${this.countryCode} payout`,
          reference: input.idempotencyKey,
          beneficiary_name: input.accountName,
        }),
      });
      const st = (body.data?.status ?? body.status ?? "").toLowerCase();
      return {
        provider: this.provider,
        providerRef: String(body.data?.reference ?? body.data?.id ?? input.idempotencyKey),
        status: st === "failed" ? "failed" : "submitted",
        message: body.message,
      };
    } catch (err) {
      return {
        provider: this.provider,
        providerRef: `flw-fail-${input.idempotencyKey}`,
        status: "failed",
        message: err instanceof Error ? err.message : "Flutterwave payout failed",
      };
    }
  }
}
