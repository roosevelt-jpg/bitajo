import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export type AssetMarkup = {
  symbol: string;
  buySpreadPct: number;
  sellSpreadPct: number;
  enabled: boolean;
};

export type FxControl = {
  /** live = CoinGecko mid; manual = use override mids */
  mode: "live" | "manual";
  usdNgnMid: number;
  usdGhsMid: number;
  /** Markup when customer buys USD with NGN (we sell USD). */
  usdNgnBuyMarkupPct: number;
  /** Markdown when customer sells USD for NGN (we buy USD). */
  usdNgnSellMarkupPct: number;
  usdGhsBuyMarkupPct: number;
  usdGhsSellMarkupPct: number;
};

export type PricingConfig = {
  defaultBuySpreadPct: number;
  defaultSellSpreadPct: number;
  fx: FxControl;
  assets: AssetMarkup[];
  updatedAt: string;
};

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "pricing.json");

function defaults(): PricingConfig {
  return {
    defaultBuySpreadPct: 0.8,
    defaultSellSpreadPct: 0.8,
    fx: {
      mode: "live",
      usdNgnMid: 1598,
      usdGhsMid: 15.4,
      usdNgnBuyMarkupPct: 0.6,
      usdNgnSellMarkupPct: 0.6,
      usdGhsBuyMarkupPct: 0.6,
      usdGhsSellMarkupPct: 0.6,
    },
    assets: [
      { symbol: "USDT", buySpreadPct: 0.7, sellSpreadPct: 0.8, enabled: true },
      { symbol: "USDC", buySpreadPct: 0.7, sellSpreadPct: 0.8, enabled: true },
      { symbol: "BTC", buySpreadPct: 0.9, sellSpreadPct: 1.0, enabled: true },
      { symbol: "ETH", buySpreadPct: 0.9, sellSpreadPct: 1.0, enabled: true },
      { symbol: "SOL", buySpreadPct: 1.0, sellSpreadPct: 1.1, enabled: true },
      { symbol: "BNB", buySpreadPct: 1.0, sellSpreadPct: 1.1, enabled: true },
      { symbol: "TRX", buySpreadPct: 1.0, sellSpreadPct: 1.1, enabled: true },
      { symbol: "USD", buySpreadPct: 0.5, sellSpreadPct: 0.5, enabled: true },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function readPricingConfig(): PricingConfig {
  try {
    if (!existsSync(STORE_PATH)) return defaults();
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as PricingConfig;
    const base = defaults();
    return {
      ...base,
      ...parsed,
      fx: { ...base.fx, ...(parsed.fx ?? {}) },
      assets: Array.isArray(parsed.assets) && parsed.assets.length > 0 ? parsed.assets : base.assets,
    };
  } catch {
    return defaults();
  }
}

export function writePricingConfig(patch: Partial<PricingConfig>): PricingConfig {
  const current = readPricingConfig();
  const next: PricingConfig = {
    ...current,
    ...patch,
    fx: { ...current.fx, ...(patch.fx ?? {}) },
    assets: patch.assets ?? current.assets,
    updatedAt: new Date().toISOString(),
  };
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(next, null, 2), "utf8");
  return next;
}

export function markupForSymbol(config: PricingConfig, symbol: string): {
  buySpreadPct: number;
  sellSpreadPct: number;
  enabled: boolean;
} {
  const row = config.assets.find((a) => a.symbol === symbol);
  return {
    buySpreadPct: row?.buySpreadPct ?? config.defaultBuySpreadPct,
    sellSpreadPct: row?.sellSpreadPct ?? config.defaultSellSpreadPct,
    enabled: row?.enabled ?? true,
  };
}

/** Customer buys asset from us → higher ₦ (our sell). */
export function applyBuySpread(mid: number, buySpreadPct: number) {
  return mid * (1 + buySpreadPct / 100);
}

/** Customer sells asset to us → lower ₦ (our buy). */
export function applySellSpread(mid: number, sellSpreadPct: number) {
  return mid * (1 - sellSpreadPct / 100);
}
