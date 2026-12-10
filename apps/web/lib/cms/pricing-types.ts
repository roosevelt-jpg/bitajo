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

/** Public marketing display — editable in admin, not hardcoded in UI. */
export type RatesDisplayConfig = {
  /** Corridors shown in ticker + rates toggle, e.g. GHS, NGN */
  quoteCurrencies: string[];
  /** Default selected corridor */
  defaultQuote: string;
  /** Button / pill labels */
  currencyLabels: Record<string, string>;
  /** Prefixes for formatted amounts */
  currencySymbols: Record<string, string>;
  /** Default ticker assets when a section omits assets */
  tickerAssets: string[];
  /** Calculator defaults when a section omits them */
  calculatorFromAssets: string[];
  calculatorToCurrencies: string[];
  calculatorDefaultAmount: string;
  /** Extra fiat mids vs USD (e.g. KES) for calculator */
  extraFxPerUsd: Record<string, number>;
};

export type PricingConfig = {
  defaultBuySpreadPct: number;
  defaultSellSpreadPct: number;
  fx: FxControl;
  assets: AssetMarkup[];
  display: RatesDisplayConfig;
  updatedAt: string;
};

/** Customer buys asset from us → higher quote (our sell). */
export function applyBuySpread(mid: number, buySpreadPct: number) {
  return mid * (1 + buySpreadPct / 100);
}

/** Customer sells asset to us → lower quote (our buy). */
export function applySellSpread(mid: number, sellSpreadPct: number) {
  return mid * (1 - sellSpreadPct / 100);
}

export function defaultRatesDisplay(): RatesDisplayConfig {
  return {
    quoteCurrencies: ["GHS", "NGN"],
    defaultQuote: "GHS",
    currencyLabels: {
      GHS: "Cedis (GHS)",
      NGN: "Naira (NGN)",
      USD: "US Dollar",
      KES: "Kenyan Shilling",
    },
    currencySymbols: {
      GHS: "GH₵",
      NGN: "₦",
      USD: "$",
      KES: "KSh",
    },
    tickerAssets: ["BTC", "ETH", "USDT", "USDC", "SOL", "BNB", "TRX"],
    calculatorFromAssets: ["USDT", "USDC", "BTC", "ETH", "SOL", "USD"],
    calculatorToCurrencies: ["GHS", "NGN", "KES", "USD"],
    calculatorDefaultAmount: "500",
    extraFxPerUsd: { KES: 129 },
  };
}
