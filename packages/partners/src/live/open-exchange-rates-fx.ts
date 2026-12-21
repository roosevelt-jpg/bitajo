import {
  rateScaledFromUsdTable,
  type FxPair,
  type FxRateAdapter,
  type FxRateQuote,
  type UsdRateTable,
} from "../fx/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

type OxrLatest = {
  timestamp?: number;
  base?: string;
  rates?: Record<string, number>;
  error?: boolean;
  message?: string;
  description?: string;
};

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
    const table = await this.getUsdRates();
    return {
      pair,
      rateScaled: rateScaledFromUsdTable(pair, table.rates),
      provider: this.provider,
      asOf: table.asOf,
    };
  }

  async getUsdRates(): Promise<UsdRateTable> {
    const qs = new URLSearchParams({ app_id: this.appId });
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
    const rates = { ...(body.rates ?? {}) };
    if (!rates.USD) rates.USD = 1;
    if (!rates.NGN || !rates.GHS) {
      throw new Error("OXR missing NGN/GHS rates");
    }
    return {
      base: "USD",
      rates,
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
    const table = await this.getUsdRates();
    return {
      pair,
      rateScaled: rateScaledFromUsdTable(pair, table.rates),
      provider: this.provider,
      asOf: table.asOf,
    };
  }

  async getUsdRates(): Promise<UsdRateTable> {
    const named = (process.env.FX_PROVIDER ?? "fixer").trim().toLowerCase();
    const path = named === "currencylayer" ? "/live" : "/latest";
    const qs = new URLSearchParams({ access_key: this.accessKey });
    const body = await partnerFetchJson<FixerLatest>(`${this.baseUrl}${path}?${qs}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (body.success === false) {
      throw new Error(body.error?.info || body.error?.type || "Fixer/CurrencyLayer error");
    }
    const raw = normalizeFixerRates(body.rates ?? {});
    const base = (body.base || (named === "currencylayer" ? "USD" : "EUR")).toUpperCase();
    const usdPerBase = base === "USD" ? 1 : raw.USD;
    if (!usdPerBase || usdPerBase <= 0) {
      throw new Error("FX feed missing USD rate");
    }
    const rates: Record<string, number> = { USD: 1 };
    for (const [code, value] of Object.entries(raw)) {
      if (code.length === 3 && value > 0) rates[code] = value / usdPerBase;
    }
    if (!rates.NGN || !rates.GHS) {
      throw new Error("FX feed missing NGN/GHS rates");
    }
    return {
      base: "USD",
      rates,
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
    if (k.length === 6 && k.startsWith("USD") && !out[k.slice(3)]) out[k.slice(3)] = v;
  }
  return out;
}
