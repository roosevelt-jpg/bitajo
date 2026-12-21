import type { FxPair, FxRateAdapter, FxRateQuote, UsdRateTable } from "../fx/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

/**
 * Generic live FX HTTP client — fail-closed without FX_BASE_URL + FX_API_KEY.
 * Expects GET {base}/v1/rates/{pair} → { rateScaled: string|number, asOf?: string }.
 * Prefer OpenExchangeRatesFxAdapter (FX_PROVIDER=openexchangerates, factory default).
 * Selected only when FX_PROVIDER=http|generic.
 */
export class HttpFxRateAdapter implements FxRateAdapter {
  readonly provider = process.env.FX_PROVIDER_NAME?.trim() || "fx-http";
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor() {
    this.baseUrl = requireEnv("FX_BASE_URL").replace(/\/$/, "");
    this.apiKey = requireEnv("FX_API_KEY");
  }

  async getRate(pair: FxPair): Promise<FxRateQuote> {
    const body = await partnerFetchJson<{
      rateScaled: string | number;
      asOf?: string;
      pair?: string;
    }>(`${this.baseUrl}/v1/rates/${encodeURIComponent(pair)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
      },
    });
    const rateScaled = BigInt(body.rateScaled);
    if (rateScaled <= 0n) {
      throw new Error("FX provider returned non-positive rate");
    }
    return {
      pair,
      rateScaled,
      provider: this.provider,
      asOf: body.asOf ?? new Date().toISOString(),
    };
  }

  async getUsdRates(): Promise<UsdRateTable> {
    const body = await partnerFetchJson<{
      rates?: Record<string, number>;
      asOf?: string;
      base?: string;
    }>(`${this.baseUrl}/v1/usd-rates`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
      },
    });
    const rates = { ...(body.rates ?? {}) };
    if (!rates.USD) rates.USD = 1;
    if (!rates.NGN || !rates.GHS) {
      throw new Error("FX provider returned no NGN/GHS rates");
    }
    return {
      base: "USD",
      rates,
      provider: this.provider,
      asOf: body.asOf ?? new Date().toISOString(),
    };
  }
}
