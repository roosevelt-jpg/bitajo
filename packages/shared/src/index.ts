export {
  WORLD_COUNTRIES,
  MAP_HIGHLIGHT_COUNTRIES,
  isWorldCountryCode,
  worldCountryName,
  type WorldCountry,
} from "./countries";

/** Launch markets — live allowlist (NG + GH) */
export const LAUNCH_COUNTRIES = ["NG", "GH"] as const;
export type LaunchCountry = (typeof LAUNCH_COUNTRIES)[number];

/**
 * Phase 4 expansion corridors — scaffolded only.
 * Signup / rails stay off until the matching `corridor.*` flag is enabled.
 */
export const EXPANSION_COUNTRIES = ["KE", "ZA", "UG", "RW"] as const;
export type ExpansionCountry = (typeof EXPANSION_COUNTRIES)[number];

export const CORRIDOR_COUNTRIES = [...LAUNCH_COUNTRIES, ...EXPANSION_COUNTRIES] as const;
export type CorridorCountry = (typeof CORRIDOR_COUNTRIES)[number];

export const PHONE_PREFIX: Record<LaunchCountry, string> = {
  NG: "+234",
  GH: "+233",
};

/** Expansion dial codes (scaffolded — not used for signup until corridor live) */
export const EXPANSION_PHONE_PREFIX: Record<ExpansionCountry, string> = {
  KE: "+254",
  ZA: "+27",
  UG: "+256",
  RW: "+250",
};

/** ITU-T E.164 — world phones accepted at signup; home KYC country stays NG/GH. */
export const WORLD_E164 = /^\+[1-9]\d{7,14}$/;

export function isWorldE164(phone: string): boolean {
  return WORLD_E164.test(phone.trim());
}

/** Home fiat by launch country (default liability; cross-hold can add the other) */
export const HOME_FIAT: Record<LaunchCountry, "NGN" | "GHS"> = {
  NG: "NGN",
  GH: "GHS",
};

/** Foreign launch fiat (the other of NGN/GHS) — provisioned only after cross-hold opt-in */
export const FOREIGN_FIAT: Record<LaunchCountry, "NGN" | "GHS"> = {
  NG: "GHS",
  GH: "NGN",
};

/** Expansion home fiat (scaffolded) */
export const EXPANSION_HOME_FIAT: Record<ExpansionCountry, "KES" | "ZAR" | "UGX" | "RWF"> = {
  KE: "KES",
  ZA: "ZAR",
  UG: "UGX",
  RW: "RWF",
};

export const FIAT_ASSETS = ["NGN", "GHS"] as const;
export type FiatAsset = (typeof FIAT_ASSETS)[number];

export const EXPANSION_FIAT_ASSETS = ["KES", "ZAR", "UGX", "RWF"] as const;
export type ExpansionFiatAsset = (typeof EXPANSION_FIAT_ASSETS)[number];

/** Ledger crypto assets (ETH is a BennyBit convert/wallet asset) */
export const CRYPTO_ASSETS = ["BTC", "ETH", "USDT", "USDC"] as const;
export type CryptoAsset = (typeof CRYPTO_ASSETS)[number];

export const ASSETS = [
  ...FIAT_ASSETS,
  ...EXPANSION_FIAT_ASSETS,
  "USD",
  ...CRYPTO_ASSETS,
] as const;
export type AssetCode = (typeof ASSETS)[number];

/** Minor-unit scale per ledger asset (integer amounts) */
export const ASSET_SCALE: Record<AssetCode, number> = {
  NGN: 2,
  GHS: 2,
  KES: 2,
  ZAR: 2,
  UGX: 0,
  RWF: 0,
  USD: 2,
  USDT: 6,
  USDC: 6,
  BTC: 8,
  ETH: 8,
};

/** Expansion fiat scales (same as ASSET_SCALE; kept for corridor helpers) */
export const EXPANSION_ASSET_SCALE: Record<ExpansionFiatAsset, number> = {
  KES: 2,
  ZAR: 2,
  UGX: 0,
  RWF: 0,
};

export function toMinorUnits(major: number, asset: AssetCode): bigint {
  const scale = ASSET_SCALE[asset];
  return BigInt(Math.round(major * 10 ** scale));
}

export function fromMinorUnits(minor: bigint | number, asset: AssetCode): number {
  const scale = ASSET_SCALE[asset];
  return Number(minor) / 10 ** scale;
}

export function isLaunchCountry(value: string): value is LaunchCountry {
  return (LAUNCH_COUNTRIES as readonly string[]).includes(value);
}

export function isExpansionCountry(value: string): value is ExpansionCountry {
  return (EXPANSION_COUNTRIES as readonly string[]).includes(value);
}

export function isCorridorCountry(value: string): value is CorridorCountry {
  return (CORRIDOR_COUNTRIES as readonly string[]).includes(value);
}

export function homeFiatFor(country: LaunchCountry): FiatAsset {
  return HOME_FIAT[country];
}

export function foreignFiatFor(country: LaunchCountry): FiatAsset {
  return FOREIGN_FIAT[country];
}

export function expansionHomeFiatFor(country: ExpansionCountry): ExpansionFiatAsset {
  return EXPANSION_HOME_FIAT[country];
}

export const KYC_TIERS = ["L0", "L1", "L2"] as const;
export type KycTier = (typeof KYC_TIERS)[number];

export const FEATURE_FLAGS = [
  "auth.signup",
  "payouts.ngn",
  "payouts.ghs",
  "deposits.ngn",
  "deposits.ghs",
  "deposits.usd",
  "crypto.deposit",
  "crypto.withdraw",
  "convert.crypto_ngn",
  "convert.crypto_ghs",
  "convert.ngn_ghs",
  "convert.usd_local",
  "wallets.cross_hold",
  "giftcards.sell",
  "giftcards.buy",
  "bills.ng",
  "bills.gh",
  "cards.issue",
  "cards.topup",
  "savings.auto",
  "checkout.merchant",
  "referrals",
  "b2b.api",
  "b2b.kyb",
  /** Phase 4 — expansion corridors (default OFF) */
  "corridor.kes",
  "corridor.zar",
  "corridor.ugx",
  "corridor.rwf",
  "deposits.kes",
  "deposits.zar",
  "deposits.ugx",
  "deposits.rwf",
  "payouts.kes",
  "payouts.zar",
  "payouts.ugx",
  "payouts.rwf",
  "fraud.advanced",
  "travel.rule",
  "ops.console",
] as const;
export type FeatureFlagKey = (typeof FEATURE_FLAGS)[number];

/**
 * Flags that stay disabled until explicitly enabled in DB / FEATURE_FLAG_OVERRIDES.
 * NG+GH rails are NOT in this list — they default on for local/dev.
 */
export const FEATURE_FLAGS_DEFAULT_OFF = [
  "corridor.kes",
  "corridor.zar",
  "corridor.ugx",
  "corridor.rwf",
  "deposits.kes",
  "deposits.zar",
  "deposits.ugx",
  "deposits.rwf",
  "payouts.kes",
  "payouts.zar",
  "payouts.ugx",
  "payouts.rwf",
  "fraud.advanced",
  "travel.rule",
] as const satisfies readonly FeatureFlagKey[];

export function isFeatureFlagDefaultOff(key: FeatureFlagKey): boolean {
  return (FEATURE_FLAGS_DEFAULT_OFF as readonly string[]).includes(key);
}

/** Map expansion country → corridor feature flag */
export const CORRIDOR_FLAG: Record<ExpansionCountry, FeatureFlagKey> = {
  KE: "corridor.kes",
  ZA: "corridor.zar",
  UG: "corridor.ugx",
  RW: "corridor.rwf",
};

export const SAVINGS_ASSETS = ["USD", "BTC"] as const;
export type SavingsAsset = (typeof SAVINGS_ASSETS)[number];

export const SAVINGS_INTERVALS = ["daily", "weekly", "monthly"] as const;
export type SavingsInterval = (typeof SAVINGS_INTERVALS)[number];

/** Referral reward paid after first qualified deposit (Phase 3) */
export const REFERRAL_REWARD_USD_MINOR = 500n; // $5.00

/** Gift-card sell brands (Phase 2) */
export const GIFT_CARD_BRANDS = [
  "Amazon",
  "Apple",
  "Google Play",
  "Steam",
  "Xbox",
  "Nike",
] as const;
export type GiftCardBrand = (typeof GIFT_CARD_BRANDS)[number];

export const BILLER_CATEGORIES = [
  "airtime",
  "data",
  "electricity",
  "cable",
] as const;
export type BillerCategory = (typeof BILLER_CATEGORIES)[number];

export const CRYPTO_CONVERT_PAIRS = [
  "BTC/NGN",
  "ETH/NGN",
  "USDT/NGN",
  "USDC/NGN",
  "BTC/GHS",
  "ETH/GHS",
  "USDT/GHS",
  "USDC/GHS",
] as const;
export type CryptoConvertPair = (typeof CRYPTO_CONVERT_PAIRS)[number];

/** NGN↔GHS cross-hold FX pairs (requires wallets.cross_hold opt-in) */
export const FIAT_FX_PAIRS = ["NGN/GHS", "GHS/NGN"] as const;
export type FiatFxPair = (typeof FIAT_FX_PAIRS)[number];

/** USD ↔ home fiat. Lets a received dollar balance become cedis or naira. */
export const USD_LOCAL_PAIRS = ["USD/NGN", "USD/GHS", "NGN/USD", "GHS/USD"] as const;
export type UsdLocalPair = (typeof USD_LOCAL_PAIRS)[number];

export const CONVERT_PAIRS = [...CRYPTO_CONVERT_PAIRS, ...FIAT_FX_PAIRS, ...USD_LOCAL_PAIRS] as const;
export type ConvertPair = (typeof CONVERT_PAIRS)[number];

export function isFiatFxPair(pair: string): pair is FiatFxPair {
  return (FIAT_FX_PAIRS as readonly string[]).includes(pair);
}

export function isUsdLocalPair(pair: string): pair is UsdLocalPair {
  return (USD_LOCAL_PAIRS as readonly string[]).includes(pair);
}

/** Fiat pairs priced by the FX adapter, including USD to local cash-out. */
export function isFxQuotedPair(pair: string): pair is FiatFxPair | UsdLocalPair {
  return isFiatFxPair(pair) || isUsdLocalPair(pair);
}

/** Home fiat on a USD local pair, or null when the pair is not USD/local. */
export function usdLocalHomeFiat(pair: string): "NGN" | "GHS" | null {
  if (pair === "USD/NGN" || pair === "NGN/USD") return "NGN";
  if (pair === "USD/GHS" || pair === "GHS/USD") return "GHS";
  return null;
}

export function isCryptoConvertPair(pair: string): pair is CryptoConvertPair {
  return (CRYPTO_CONVERT_PAIRS as readonly string[]).includes(pair);
}

/** Expansion convert pairs — gated by corridor.* flags (default OFF) */
export const EXPANSION_CONVERT_PAIRS = [
  "BTC/KES",
  "ETH/KES",
  "USDT/KES",
  "USDC/KES",
  "BTC/ZAR",
  "ETH/ZAR",
  "USDT/ZAR",
  "USDC/ZAR",
  "BTC/UGX",
  "ETH/UGX",
  "USDT/UGX",
  "USDC/UGX",
  "BTC/RWF",
  "ETH/RWF",
  "USDT/RWF",
  "USDC/RWF",
] as const;
export type ExpansionConvertPair = (typeof EXPANSION_CONVERT_PAIRS)[number];

export const ALL_CONVERT_PAIRS = [
  ...CRYPTO_CONVERT_PAIRS,
  ...FIAT_FX_PAIRS,
  ...USD_LOCAL_PAIRS,
  ...EXPANSION_CONVERT_PAIRS,
] as const;
export type AnyConvertPair = (typeof ALL_CONVERT_PAIRS)[number];

export function isExpansionConvertPair(pair: string): pair is ExpansionConvertPair {
  return (EXPANSION_CONVERT_PAIRS as readonly string[]).includes(pair);
}

export function isCryptoAsset(value: string): value is CryptoAsset {
  return (CRYPTO_ASSETS as readonly string[]).includes(value);
}

export function expansionCountryForFiat(
  asset: ExpansionFiatAsset,
): ExpansionCountry {
  const map: Record<ExpansionFiatAsset, ExpansionCountry> = {
    KES: "KE",
    ZAR: "ZA",
    UGX: "UG",
    RWF: "RW",
  };
  return map[asset];
}

export const QUOTE_TTL_SECONDS = 20;
