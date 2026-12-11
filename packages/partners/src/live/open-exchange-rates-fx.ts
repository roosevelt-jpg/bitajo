import type { FxPair, FxRateAdapter, FxRateQuote } from "../fx/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

type OxrLatest = {
  timestamp?: number;
  base?: string;
  rates?: Record<string, number>;
  error?: boolean;
  message?: string;
  description?: string;
};

const SCALE = 100_000_000n; // 1e8 — same as crypto convert / MockFxRateAdapter

/**
 * Primary live FX: Open Exchange Rates (https://openexchangerates.org).
 * Free plan is USD-base — we cross NGN↔GHS from USD quotes.
 *
 * Env: FX_API_KEY (OXR app_id) required.
 * Optional: FX_BASE_URL (default https://openexchangerates.org/api),
 *           FX_PROVIDER_NAME
 *
 * Alternate providers (Fixer / CurrencyLayer) use the same FX_API_KEY + FX_PROVIDER=
 * fixer|currencylayer — see FixerStyleFxRateAdapter.
 */
export class OpenExchangeRatesFxAdapter implements FxRateAdapter {
  readonly provider = process.env.FX_PROVIDER_NAME?.trim() || "open-exchange-rates";
  private readonly baseUrl: string;
  private readonly appId: string;

  constructor() {
    this.appId = requireEnv("FX_API_KEY");
    this.baseUrl = (
      process.env.FX_BASE_URL?.trim() || "https://openexchangerates.org/api"
    ).replace(/\/$/, "");
  }

  async getRate(pair: FxPair): Promise<FxRateQuote> {
    const qs = new URLSearchParams({
      app_id: this.appId,
      symbols: "NGN,GHS",
    });
    const body = await partnerFetchJson<OxrLatest>(
      `${this.baseUrl}/latest.json?${qs}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Token ${this.appId}`,
        },
      },
    );
    if (body.error) {
      throw new Error(body.description || body.message || "OXR error");
    }
    const ngn = body.rates?.NGN;
    const ghs = body.rates?.GHS;
    if (!ngn || !ghs || ngn <= 0 || ghs <= 0) {
      throw new Error("OXR missing NGN/GHS rates");
    }
    // rates are units of currency per 1 USD → cross: 1 GHS = NGN/GHS NGN
    const ghsPerNgn = ghs / ngn;
    const ngnPerGhs = ngn / ghs;
    const major = pair === "GHS/NGN" ? ngnPerGhs : ghsPerNgn;
    const rateScaled = BigInt(Math.round(major * Number(SCALE)));
    if (rateScaled <= 0n) {
      throw new Error("OXR produced non-positive cross rate");
    }
    return {
      pair,
      rateScaled,
      provider: this.provider,
      asOf: body.timestamp
        ? new Date(body.timestamp * 1000).toISOString()
        : new Date().toISOString(),
    };
  }
}

type FixerLatest = {
  success?: boolean;
  timestamp?: number;
  base?: string;
  rates?: Record<string, number>;
  error?: { info?: string; type?: string };
};

/**
 * Fixer.io / CurrencyLayer-style latest rates (access_key query param).
 * Free Fixer is EUR-base — we still cross NGN↔GHS from whatever base is returned.
 * Set FX_PROVIDER=fixer|currencylayer and FX_API_KEY=access_key.
 */
export class FixerStyleFxRateAdapter implements FxRateAdapter {
  readonly provider =
    process.env.FX_PROVIDER_NAME?.trim() ||
    (process.env.FX_PROVIDER?.trim().toLowerCase() === "currencylayer"
      ? "currencylayer"
      : "fixer");
  private readonly baseUrl: string;
  private readonly accessKey: string;

  constructor() {
    this.accessKey = requireEnv("FX_API_KEY");
    const named = (process.env.FX_PROVIDER ?? "fixer").trim().toLowerCase();
    this.baseUrl = (
      process.env.FX_BASE_URL?.trim() ||
      (named === "currencylayer"
        ? "https://api.currencylayer.com"
        : "https://data.fixer.io/api")
    ).replace(/\/$/, "");
  }

  async getRate(pair: FxPair): Promise<FxRateQuote> {
    const named = (process.env.FX_PROVIDER ?? "fixer").trim().toLowerCase();
    const path = named === "currencylayer" ? "/live" : "/latest";
    const qs = new URLSearchParams({
      access_key: this.accessKey,
      currencies: "NGN,GHS",
      symbols: "NGN,GHS",
    });
    const body = await partnerFetchJson<FixerLatest>(`${this.baseUrl}${path}?${qs}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (body.success === false) {
      throw new Error(body.error?.info || body.error?.type || "Fixer/CurrencyLayer error");
    }
    // CurrencyLayer prefixes quotes as USDN GN etc. when source=USD
    const rates = normalizeFixerRates(body.rates ?? {});
    const ngn = rates.NGN;
    const ghs = rates.GHS;
    if (!ngn || !ghs || ngn <= 0 || ghs <= 0) {
      throw new Error("FX feed missing NGN/GHS rates");
    }
    const major = pair === "GHS/NGN" ? ngn / ghs : ghs / ngn;
    const rateScaled = BigInt(Math.round(major * Number(SCALE)));
    if (rateScaled <= 0n) {
      throw new Error("FX feed produced non-positive cross rate");
    }
    return {
      pair,
      rateScaled,
      provider: this.provider,
      asOf: body.timestamp
        ? new Date(body.timestamp * 1000).toISOString()
        : new Date().toISOString(),
    };
  }
}

function normalizeFixerRates(rates: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = { ...rates };
  for (const [k, v] of Object.entries(rates)) {
    if (k.endsWith("NGN") && !out.NGN) out.NGN = v;
    if (k.endsWith("GHS") && !out.GHS) out.GHS = v;
  }
  return out;
}
