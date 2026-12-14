import type {
  CryptoQuote,
  CryptoQuoteAdapter,
  CryptoQuotePair,
} from "../crypto-quotes/types.js";

const COIN_IDS: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  USDT: "tether",
  USDC: "usd-coin",
};

const VS: Record<string, string> = {
  NGN: "ngn",
  GHS: "ghs",
  KES: "kes",
  ZAR: "zar",
  UGX: "ugx",
  RWF: "rwf",
};

type CacheRow = { at: number; prices: Record<string, Record<string, number>> };
let cache: CacheRow | null = null;
const CACHE_MS = 30_000;

/**
 * Live crypto convert quotes via CoinGecko simple/price.
 * Public feed — no key required. Optional COINGECKO_API_KEY sent as x-cg-demo-api-key.
 * Fail-closed: throws if the feed is down or a pair price is missing.
 */
export class CoinGeckoCryptoQuoteAdapter implements CryptoQuoteAdapter {
  readonly provider = "coingecko";
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = (
      process.env.COINGECKO_BASE_URL?.trim() || "https://api.coingecko.com/api/v3"
    ).replace(/\/$/, "");
  }

  async getRate(pair: CryptoQuotePair): Promise<CryptoQuote> {
    const [base, quote] = pair.split("/") as [string, string];
    const id = COIN_IDS[base];
    const vs = VS[quote];
    if (!id || !vs) {
      throw new Error(`Unsupported crypto quote pair ${pair}`);
    }
    const prices = await this.loadPrices();
    const px = prices[id]?.[vs];
    if (typeof px !== "number" || !Number.isFinite(px) || px <= 0) {
      throw new Error(`CoinGecko missing ${base}/${quote} price — convert fail-closed`);
    }
    const rateScaled = BigInt(Math.round(px * 1e8));
    if (rateScaled <= 0n) {
      throw new Error(`CoinGecko ${base}/${quote} rate rounded to zero`);
    }
    return {
      pair,
      rateScaled,
      provider: this.provider,
      asOf: new Date().toISOString(),
    };
  }

  private async loadPrices(): Promise<Record<string, Record<string, number>>> {
    const now = Date.now();
    if (cache && now - cache.at < CACHE_MS) return cache.prices;

    const ids = [...new Set(Object.values(COIN_IDS))].join(",");
    const vs = [...new Set(Object.values(VS))].join(",");
    const url =
      `${this.baseUrl}/simple/price?ids=${encodeURIComponent(ids)}` +
      `&vs_currencies=${encodeURIComponent(vs)}`;
    const headers: Record<string, string> = { Accept: "application/json" };
    const key = process.env.COINGECKO_API_KEY?.trim();
    if (key) headers["x-cg-demo-api-key"] = key;

    const res = await fetch(url, { headers });
    if (!res.ok) {
      throw new Error(`CoinGecko HTTP ${res.status} — convert quotes fail-closed`);
    }
    const raw = (await res.json()) as Record<string, Record<string, number>>;
    if (!raw || typeof raw !== "object") {
      throw new Error("CoinGecko returned empty price payload");
    }
    cache = { at: now, prices: raw };
    return raw;
  }
}
