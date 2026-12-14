import type { LaunchCountry } from "@bitajo/shared";
import { BillerBaseAdapter } from "../billers/adapter.js";
import type {
  BillerCatalogItem,
  PayBillInput,
  PayBillResult,
} from "../billers/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

type FlwCategory = {
  id?: number | string;
  name?: string;
  biller_code?: string;
  country?: string;
  is_airtime?: boolean;
  default_commission?: number;
};

type FlwBiller = {
  id?: number | string;
  name?: string;
  biller_code?: string;
  country?: string;
  item_code?: string;
  amount?: number;
};

function mapCategory(raw: string | undefined): BillerCatalogItem["category"] | null {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("airtime") || s.includes("air time")) return "airtime";
  if (s.includes("data") || s.includes("bundle")) return "data";
  if (s.includes("power") || s.includes("electric") || s.includes("prepaid")) {
    return "electricity";
  }
  if (s.includes("cable") || s.includes("dstv") || s.includes("gotv") || s.includes("tv")) {
    return "cable";
  }
  return null;
}

/**
 * Named NG/GH bill aggregator — Flutterwave Bills.
 * Docs: https://developer.flutterwave.com/docs/bills-payment
 * Env: FLUTTERWAVE_SECRET_KEY; optional FLUTTERWAVE_BASE_URL.
 */
export class FlutterwaveBillerAdapter extends BillerBaseAdapter {
  readonly provider = "flutterwave-bills";
  private readonly secret: string;
  private readonly baseUrl: string;

  constructor() {
    super();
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

  async listBillers(countryCode: LaunchCountry): Promise<BillerCatalogItem[]> {
    const assetCode = countryCode === "NG" ? "NGN" : "GHS";
    const body = await partnerFetchJson<{
      status?: string;
      data?: FlwCategory[];
    }>(
      `${this.baseUrl}/bill-categories?country=${encodeURIComponent(countryCode)}`,
      { method: "GET", headers: this.headers() },
    );
    const rows = body.data ?? [];
    const items: BillerCatalogItem[] = [];
    for (const row of rows) {
      const category = mapCategory(row.name);
      if (!category) continue;
      const billerId = String(row.biller_code ?? row.id ?? "");
      if (!billerId) continue;
      items.push({
        billerId,
        name: row.name ?? billerId,
        category,
        countryCode,
        assetCode,
        minAmountMinor: 50_00n,
        maxAmountMinor: 500_000_00n,
      });
    }
    if (items.length > 0) return items;

    // Fallback: list billers endpoint when categories are empty
    const billers = await partnerFetchJson<{ data?: FlwBiller[] }>(
      `${this.baseUrl}/billers?country=${encodeURIComponent(countryCode)}`,
      { method: "GET", headers: this.headers() },
    );
    for (const row of billers.data ?? []) {
      const category = mapCategory(row.name) ?? "airtime";
      const billerId = String(row.biller_code ?? row.item_code ?? row.id ?? "");
      if (!billerId) continue;
      items.push({
        billerId,
        name: row.name ?? billerId,
        category,
        countryCode,
        assetCode,
        minAmountMinor: 50_00n,
        maxAmountMinor: 500_000_00n,
      });
    }
    return items;
  }

  async payBill(input: PayBillInput): Promise<PayBillResult> {
    const amountMajor = Number(input.amountMinor) / 100;
    try {
      const body = await partnerFetchJson<{
        status?: string;
        message?: string;
        data?: {
          flw_ref?: string;
          tx_ref?: string;
          token?: string;
          recharge_token?: string;
        };
      }>(`${this.baseUrl}/bills`, {
        method: "POST",
        headers: this.headers(input.idempotencyKey),
        body: JSON.stringify({
          country: input.countryCode,
          customer: input.customerRef,
          amount: amountMajor,
          recurrence: "ONCE",
          type: input.billerId,
          reference: input.idempotencyKey,
        }),
      });
      const ok = (body.status ?? "").toLowerCase() === "success";
      return {
        provider: this.provider,
        providerRef: String(
          body.data?.flw_ref ?? body.data?.tx_ref ?? input.idempotencyKey,
        ),
        status: ok ? "submitted" : "failed",
        token: body.data?.token ?? body.data?.recharge_token,
        message: body.message,
      };
    } catch (err) {
      return {
        provider: this.provider,
        providerRef: `flw-fail-${input.idempotencyKey}`,
        status: "failed",
        message: err instanceof Error ? err.message : "Flutterwave bill payment failed",
      };
    }
  }
}
