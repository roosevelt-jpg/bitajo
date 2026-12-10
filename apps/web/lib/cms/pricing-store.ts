import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  defaultRatesDisplay,
  type AssetMarkup,
  type PricingConfig,
  type RatesDisplayConfig,
} from "@/lib/cms/pricing-types";

export type {
  AssetMarkup,
  FxControl,
  PricingConfig,
  RatesDisplayConfig,
} from "@/lib/cms/pricing-types";
export {
  applyBuySpread,
  applySellSpread,
  defaultRatesDisplay,
} from "@/lib/cms/pricing-types";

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
    display: defaultRatesDisplay(),
    updatedAt: new Date().toISOString(),
  };
}

function mergeDisplay(
  base: RatesDisplayConfig,
  patch?: Partial<RatesDisplayConfig> | null,
): RatesDisplayConfig {
  if (!patch) return base;
  return {
    ...base,
    ...patch,
    currencyLabels: { ...base.currencyLabels, ...(patch.currencyLabels ?? {}) },
    currencySymbols: { ...base.currencySymbols, ...(patch.currencySymbols ?? {}) },
    extraFxPerUsd: { ...base.extraFxPerUsd, ...(patch.extraFxPerUsd ?? {}) },
    quoteCurrencies:
      Array.isArray(patch.quoteCurrencies) && patch.quoteCurrencies.length > 0
        ? patch.quoteCurrencies
        : base.quoteCurrencies,
    tickerAssets:
      Array.isArray(patch.tickerAssets) && patch.tickerAssets.length > 0
        ? patch.tickerAssets
        : base.tickerAssets,
    calculatorFromAssets:
      Array.isArray(patch.calculatorFromAssets) && patch.calculatorFromAssets.length > 0
        ? patch.calculatorFromAssets
        : base.calculatorFromAssets,
    calculatorToCurrencies:
      Array.isArray(patch.calculatorToCurrencies) && patch.calculatorToCurrencies.length > 0
        ? patch.calculatorToCurrencies
        : base.calculatorToCurrencies,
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
      display: mergeDisplay(base.display, parsed.display),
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
    display: mergeDisplay(current.display, patch.display),
    updatedAt: new Date().toISOString(),
  };
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(next, null, 2), "utf8");
  return next;
}

export function markupForSymbol(
  config: PricingConfig,
  symbol: string,
): {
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

export function listAssetMarkups(config: PricingConfig): AssetMarkup[] {
  return config.assets;
}
