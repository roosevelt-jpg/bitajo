import type { LaunchCountry } from "@bitajo/shared";
import { BillerBaseAdapter } from "../billers/adapter.js";
import type {
  BillerCatalogItem,
  PayBillInput,
  PayBillResult,
} from "../billers/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

/**
 * Generic biller aggregator HTTP client.
 * Env: BILLER_BASE_URL, BILLER_API_KEY.
 */
export class HttpBillerAdapter extends BillerBaseAdapter {
  readonly provider = process.env.BILLER_PROVIDER_NAME?.trim() || "biller-http";
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor() {
    super();
    this.baseUrl = requireEnv("BILLER_BASE_URL").replace(/\/$/, "");
    this.apiKey = requireEnv("BILLER_API_KEY");
  }

  private headers(idempotencyKey?: string): Record<string, string> {
    const h: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    };
    if (idempotencyKey) h["Idempotency-Key"] = idempotencyKey;
    return h;
  }

  async listBillers(countryCode: LaunchCountry): Promise<BillerCatalogItem[]> {
    const qs = new URLSearchParams({ country: countryCode });
    const body = await partnerFetchJson<{
      billers?: Array<{
        billerId: string;
        name: string;
        category: BillerCatalogItem["category"];
        countryCode: LaunchCountry;
        assetCode: "NGN" | "GHS";
        minAmountMinor: string | number;
        maxAmountMinor: string | number;
      }>;
    }>(`${this.baseUrl}/v1/billers?${qs}`, {
      method: "GET",
      headers: this.headers(),
    });
    return (body.billers ?? []).map((b) => ({
      billerId: b.billerId,
      name: b.name,
      category: b.category,
      countryCode: b.countryCode,
      assetCode: b.assetCode,
      minAmountMinor: BigInt(b.minAmountMinor),
      maxAmountMinor: BigInt(b.maxAmountMinor),
    }));
  }

  async payBill(input: PayBillInput): Promise<PayBillResult> {
    try {
      const body = await partnerFetchJson<{
        providerRef?: string;
        id?: string;
        status?: string;
        token?: string;
        message?: string;
      }>(`${this.baseUrl}/v1/payments`, {
        method: "POST",
        headers: this.headers(input.idempotencyKey),
        body: JSON.stringify({
          idempotencyKey: input.idempotencyKey,
          userId: input.userId,
          countryCode: input.countryCode,
          billerId: input.billerId,
          customerRef: input.customerRef,
          amountMinor: input.amountMinor.toString(),
          assetCode: input.assetCode,
        }),
      });
      return {
        provider: this.provider,
        providerRef: String(body.providerRef ?? body.id ?? input.idempotencyKey),
        status: body.status === "failed" ? "failed" : "submitted",
        token: body.token,
        message: body.message,
      };
    } catch (err) {
      return {
        provider: this.provider,
        providerRef: `bill-fail-${input.idempotencyKey}`,
        status: "failed",
        message: err instanceof Error ? err.message : "payment failed",
      };
    }
  }
}
