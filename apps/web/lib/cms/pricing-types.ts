export type AssetMarkup = {
  symbol: string;
  buySpreadPct: number;
  sellSpreadPct: number;
  enabled: boolean;
};

/** Legacy FX fields kept for older pricing.json files. */
export type FxControl = {
  mode: "live" | "manual";
  usdNgnMid: number;
  usdGhsMid: number;
  usdNgnBuyMarkupPct: number;
  usdNgnSellMarkupPct: number;
  usdGhsBuyMarkupPct: number;
  usdGhsSellMarkupPct: number;
};

/**
 * One payout / quote corridor. Admin can add any country code anytime —
 * not limited to Ghana or Nigeria.
 */
export type Corridor = {
  /** ISO-ish currency code, e.g. GHS, NGN, KES, ZAR */
  code: string;
  /** Country label, e.g. Ghana */
  country: string;
  /** ISO 3166-1 alpha-2 for flags, e.g. GH */
  countryCode?: string;
  /** UI label, e.g. Cedis (GHS) */
  label: string;
  /** Amount prefix, e.g. GH₵ */
  symbol: string;
  enabled: boolean;
  /** Units of this currency per 1 USD (mid) */
  usdMid: number;
  buyMarkupPct: number;
  sellMarkupPct: number;
  /**
   * live = pull mid from CoinGecko when `coingeckoVs` is set;
   * manual = always use usdMid.
   */
  rateMode: "live" | "manual";
  /** CoinGecko vs_currency slug, e.g. ngn, ghs, kes */
  coingeckoVs?: string;
};

/** Public marketing display — editable in admin. */
export type RatesDisplayConfig = {
  /** Default selected corridor code */
  defaultQuote: string;
  tickerAssets: string[];
  calculatorFromAssets: string[];
  /** Extra receive currencies beyond enabled corridors (e.g. USD) */
  calculatorExtraTo: string[];
  calculatorDefaultAmount: string;
  currencyLabels: Record<string, string>;
  currencySymbols: Record<string, string>;
  /** @deprecated derived from corridors — kept for older clients */
  quoteCurrencies?: string[];
  calculatorToCurrencies?: string[];
  extraFxPerUsd?: Record<string, number>;
};

export type PricingConfig = {
  defaultBuySpreadPct: number;
  defaultSellSpreadPct: number;
  fx: FxControl;
  corridors: Corridor[];
  assets: AssetMarkup[];
  display: RatesDisplayConfig;
  updatedAt: string;
};

export function applyBuySpread(mid: number, buySpreadPct: number) {
  return mid * (1 + buySpreadPct / 100);
}

export function applySellSpread(mid: number, sellSpreadPct: number) {
  return mid * (1 - sellSpreadPct / 100);
}

export function defaultCorridors(): Corridor[] {
  return [
    {
      code: "GHS",
      country: "Ghana",
      countryCode: "GH",
      label: "Cedis (GHS)",
      symbol: "GH₵",
      enabled: true,
      usdMid: 15.4,
      buyMarkupPct: 0.6,
      sellMarkupPct: 0.6,
      rateMode: "live",
      coingeckoVs: "ghs",
    },
    {
      code: "NGN",
      country: "Nigeria",
      countryCode: "NG",
      label: "Naira (NGN)",
      symbol: "₦",
      enabled: true,
      usdMid: 1598,
      buyMarkupPct: 0.6,
      sellMarkupPct: 0.6,
      rateMode: "live",
      coingeckoVs: "ngn",
    },
    {
      code: "KES",
      country: "Kenya",
      countryCode: "KE",
      label: "Shilling (KES)",
      symbol: "KSh",
      enabled: false,
      usdMid: 129,
      buyMarkupPct: 0.7,
      sellMarkupPct: 0.7,
      rateMode: "manual",
      coingeckoVs: "kes",
    },
    {
      code: "CAD",
      country: "Canada",
      countryCode: "CA",
      label: "Dollar (CAD)",
      symbol: "C$",
      enabled: true,
      usdMid: 1.36,
      buyMarkupPct: 0.6,
      sellMarkupPct: 0.6,
      rateMode: "live",
      coingeckoVs: "cad",
    },
    {
      code: "AED",
      country: "United Arab Emirates",
      countryCode: "AE",
      label: "Dirham (AED)",
      symbol: "د.إ",
      enabled: true,
      usdMid: 3.6725,
      buyMarkupPct: 0.6,
      sellMarkupPct: 0.6,
      rateMode: "live",
      coingeckoVs: "aed",
    },
  ];
}

export function defaultRatesDisplay(): RatesDisplayConfig {
  const corridors = defaultCorridors();
  const enabled = corridors.filter((c) => c.enabled);
  return {
    defaultQuote: enabled[0]?.code ?? "GHS",
    tickerAssets: ["BTC", "ETH", "USDT", "USDC", "SOL", "BNB", "TRX"],
    calculatorFromAssets: ["USDT", "USDC", "BTC", "ETH", "SOL", "USD"],
    calculatorExtraTo: ["USD"],
    calculatorDefaultAmount: "500",
    currencyLabels: Object.fromEntries(corridors.map((c) => [c.code, c.label])),
    currencySymbols: Object.fromEntries(corridors.map((c) => [c.code, c.symbol])),
    quoteCurrencies: enabled.map((c) => c.code),
    calculatorToCurrencies: [...enabled.map((c) => c.code), "USD"],
    extraFxPerUsd: Object.fromEntries(corridors.map((c) => [c.code, c.usdMid])),
  };
}

export function enabledCorridors(config: {
  corridors?: Corridor[];
}): Corridor[] {
  const list = config.corridors?.length ? config.corridors : defaultCorridors();
  return list.filter((c) => c.enabled && c.code);
}

export function syncDisplayFromCorridors(
  display: RatesDisplayConfig,
  corridors: Corridor[],
): RatesDisplayConfig {
  const enabled = corridors.filter((c) => c.enabled);
  const labels = { ...display.currencyLabels };
  const symbols = { ...display.currencySymbols };
  const extra: Record<string, number> = { ...(display.extraFxPerUsd ?? {}) };
  for (const c of corridors) {
    labels[c.code] = c.label;
    symbols[c.code] = c.symbol;
    extra[c.code] = c.usdMid;
  }
  const defaultQuote =
    enabled.find((c) => c.code === display.defaultQuote)?.code ??
    enabled[0]?.code ??
    display.defaultQuote;
  return {
    ...display,
    defaultQuote,
    currencyLabels: labels,
    currencySymbols: symbols,
    quoteCurrencies: enabled.map((c) => c.code),
    calculatorToCurrencies: [
      ...enabled.map((c) => c.code),
      ...(display.calculatorExtraTo ?? ["USD"]),
    ],
    extraFxPerUsd: extra,
  };
}

export function blankCorridor(): Corridor {
  return {
    code: "",
    country: "",
    countryCode: "",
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
