import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  defaultCorridors,
  defaultRatesDisplay,
  syncDisplayFromCorridors,
  type AssetMarkup,
  type Corridor,
  type PricingConfig,
  type RatesDisplayConfig,
} from "@/lib/cms/pricing-types";

export type {
  AssetMarkup,
  Corridor,
  FxControl,
  PricingConfig,
  RatesDisplayConfig,
} from "@/lib/cms/pricing-types";
export {
  applyBuySpread,
  applySellSpread,
  blankCorridor,
  defaultCorridors,
  defaultRatesDisplay,
  enabledCorridors,
  syncDisplayFromCorridors,
} from "@/lib/cms/pricing-types";

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "pricing.json");

function defaults(): PricingConfig {
  const corridors = defaultCorridors();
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
    corridors,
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
    display: syncDisplayFromCorridors(defaultRatesDisplay(), corridors),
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
    extraFxPerUsd: { ...(base.extraFxPerUsd ?? {}), ...(patch.extraFxPerUsd ?? {}) },
    tickerAssets:
      Array.isArray(patch.tickerAssets) && patch.tickerAssets.length > 0
        ? patch.tickerAssets
        : base.tickerAssets,
    calculatorFromAssets:
      Array.isArray(patch.calculatorFromAssets) && patch.calculatorFromAssets.length > 0
        ? patch.calculatorFromAssets
        : base.calculatorFromAssets,
    calculatorExtraTo:
      Array.isArray(patch.calculatorExtraTo) && patch.calculatorExtraTo.length > 0
        ? patch.calculatorExtraTo
        : base.calculatorExtraTo,
  };
}

/** Ensure seeded default corridors (e.g. CAD, AED) appear even on older pricing.json. */
function mergeMissingDefaultCorridors(existing: Corridor[]): Corridor[] {
  const byCode = new Map(
    existing
      .filter((c) => c.code)
      .map((c) => [c.code.toUpperCase(), c] as const),
  );
  for (const seed of defaultCorridors()) {
    if (!byCode.has(seed.code)) byCode.set(seed.code, seed);
  }
  return [...byCode.values()];
}

/** Lift legacy fx + display.extraFxPerUsd into corridors when missing. */
function hydrateCorridors(parsed: Partial<PricingConfig>): Corridor[] {
  if (Array.isArray(parsed.corridors) && parsed.corridors.length > 0) {
    return mergeMissingDefaultCorridors(
      parsed.corridors.map((c) => ({
        ...blankish(),
        ...c,
        code: String(c.code || "").toUpperCase(),
        enabled: c.enabled !== false,
        rateMode: c.rateMode === "live" ? "live" : "manual",
      })),
    );
  }

  const base = defaultCorridors();
  const fx = parsed.fx;
  const extra = parsed.display?.extraFxPerUsd ?? {};
  const quotes = parsed.display?.quoteCurrencies;

  return base.map((c) => {
    let usdMid = c.usdMid;
    let buy = c.buyMarkupPct;
    let sell = c.sellMarkupPct;
    if (c.code === "NGN" && fx) {
      usdMid = fx.usdNgnMid ?? usdMid;
      buy = fx.usdNgnBuyMarkupPct ?? buy;
      sell = fx.usdNgnSellMarkupPct ?? sell;
    }
    if (c.code === "GHS" && fx) {
      usdMid = fx.usdGhsMid ?? usdMid;
      buy = fx.usdGhsBuyMarkupPct ?? buy;
      sell = fx.usdGhsSellMarkupPct ?? sell;
    }
    if (typeof extra[c.code] === "number") usdMid = extra[c.code]!;
    const enabled = quotes?.length ? quotes.includes(c.code) : c.enabled;
    return {
      ...c,
      usdMid,
      buyMarkupPct: buy,
      sellMarkupPct: sell,
      enabled,
      rateMode: fx?.mode === "manual" ? "manual" : c.rateMode,
    };
  });
}

function blankish(): Corridor {
  return {
    code: "",
    country: "",
    label: "",
    symbol: "",
    enabled: true,
    usdMid: 1,
    buyMarkupPct: 0.6,
    sellMarkupPct: 0.6,
    rateMode: "manual",
    coingeckoVs: "",
  };
}

export function readPricingConfig(): PricingConfig {
  try {
    if (!existsSync(STORE_PATH)) return defaults();
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as Partial<PricingConfig>;
    const base = defaults();
    const corridors = hydrateCorridors(parsed);
    const display = syncDisplayFromCorridors(
      mergeDisplay(base.display, parsed.display),
      corridors,
    );
    return {
      ...base,
      ...parsed,
      fx: { ...base.fx, ...(parsed.fx ?? {}) },
      corridors,
      assets:
        Array.isArray(parsed.assets) && parsed.assets.length > 0 ? parsed.assets : base.assets,
      display,
    };
  } catch {
    return defaults();
  }
}

export function writePricingConfig(patch: Partial<PricingConfig>): PricingConfig {
  const current = readPricingConfig();
  const corridors = patch.corridors ?? current.corridors;
  const display = syncDisplayFromCorridors(
    mergeDisplay(current.display, patch.display),
    corridors,
  );

  // Keep legacy fx mirrors in sync for older readers.
  const ngn = corridors.find((c) => c.code === "NGN");
  const ghs = corridors.find((c) => c.code === "GHS");
  const fx = {
    ...current.fx,
    ...(patch.fx ?? {}),
    usdNgnMid: ngn?.usdMid ?? current.fx.usdNgnMid,
    usdGhsMid: ghs?.usdMid ?? current.fx.usdGhsMid,
    usdNgnBuyMarkupPct: ngn?.buyMarkupPct ?? current.fx.usdNgnBuyMarkupPct,
    usdNgnSellMarkupPct: ngn?.sellMarkupPct ?? current.fx.usdNgnSellMarkupPct,
    usdGhsBuyMarkupPct: ghs?.buyMarkupPct ?? current.fx.usdGhsBuyMarkupPct,
    usdGhsSellMarkupPct: ghs?.sellMarkupPct ?? current.fx.usdGhsSellMarkupPct,
  };

  const next: PricingConfig = {
    ...current,
    ...patch,
    fx,
    corridors,
    assets: patch.assets ?? current.assets,
    display,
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
