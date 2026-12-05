/** Launch markets — Phase 1 allowlist only */
export const LAUNCH_COUNTRIES = ["NG", "GH"] as const;
export type LaunchCountry = (typeof LAUNCH_COUNTRIES)[number];

export const PHONE_PREFIX: Record<LaunchCountry, string> = {
  NG: "+234",
  GH: "+233",
};

/** Home fiat by country (MVP home-currency liability only) */
export const HOME_FIAT: Record<LaunchCountry, "NGN" | "GHS"> = {
  NG: "NGN",
  GH: "GHS",
};

export const FIAT_ASSETS = ["NGN", "GHS"] as const;
export type FiatAsset = (typeof FIAT_ASSETS)[number];

/** Phase 1 crypto assets (gift cards deferred) */
export const CRYPTO_ASSETS = ["BTC", "USDT", "USDC"] as const;
export type CryptoAsset = (typeof CRYPTO_ASSETS)[number];

export const ASSETS = [...FIAT_ASSETS, "USD", ...CRYPTO_ASSETS] as const;
export type AssetCode = (typeof ASSETS)[number];

/** Minor-unit scale per asset (integer ledger amounts) */
export const ASSET_SCALE: Record<AssetCode, number> = {
  NGN: 2,
  GHS: 2,
  USD: 2,
  USDT: 6,
  USDC: 6,
  BTC: 8,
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

export function homeFiatFor(country: LaunchCountry): FiatAsset {
  return HOME_FIAT[country];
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
] as const;
export type FeatureFlagKey = (typeof FEATURE_FLAGS)[number];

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

export const CONVERT_PAIRS = [
  "BTC/NGN",
  "USDT/NGN",
  "USDC/NGN",
  "BTC/GHS",
  "USDT/GHS",
  "USDC/GHS",
] as const;
export type ConvertPair = (typeof CONVERT_PAIRS)[number];

export const QUOTE_TTL_SECONDS = 20;
