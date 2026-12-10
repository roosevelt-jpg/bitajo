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

/** Customer buys asset from us → higher ₦ (our sell). */
export function applyBuySpread(mid: number, buySpreadPct: number) {
  return mid * (1 + buySpreadPct / 100);
}

/** Customer sells asset to us → lower ₦ (our buy). */
export function applySellSpread(mid: number, sellSpreadPct: number) {
  return mid * (1 - sellSpreadPct / 100);
}
