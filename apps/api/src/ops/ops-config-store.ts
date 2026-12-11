import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export type OpsRatesConfig = {
  usdNgnBase: number;
  btcUsd: number;
  usdtUsd: number;
  crypto: Array<{
    asset: string;
    marketUsd: number;
    buySpreadPct: number;
    sellSpreadPct: number;
    live: boolean;
  }>;
  fx: Array<{ pair: string; buy: number; sell: number }>;
  giftCards: Array<{
    card: string;
    country: string;
    type: string;
    rateNgnPerUsd: number;
    active: boolean;
  }>;
  /**
   * Bitajo profit on gift-card trades (applied after partner quote).
   * Fail-closed defaults: non-zero sell + buy margins so missing config
   * never pays users partner face without Bitajo take.
   */
  giftCardMargins: {
    /** % taken from sell settlement (user receives less). */
    sellMarkupPct: number;
    /** Flat fee in settlement-currency minor units (kobo/pesewas). */
    sellFixedFeeMinor: number;
    /** % added to buy debit (user pays more than catalog face). */
    buyMarkupPct: number;
  };
  fees: {
    ngnWithdrawalMinor: number;
    freeWithdrawalsPerMonth: number;
    usdDepositFeePct: number;
    cardCreationUsdMinor: number;
    cardMonthlyUsdMinor: number;
    cardFundingPct: number;
  };
  updatedAt: string;
};

/** Fail-closed gift-card margin defaults (protect Bitajo take). */
export const DEFAULT_GIFT_CARD_MARGINS: OpsRatesConfig["giftCardMargins"] = {
  sellMarkupPct: 3,
  sellFixedFeeMinor: 0,
  buyMarkupPct: 2,
};

export function normalizeGiftCardMargins(
  input?: Partial<OpsRatesConfig["giftCardMargins"]> | null,
): OpsRatesConfig["giftCardMargins"] {
  const sellMarkupPct = Number(input?.sellMarkupPct);
  const sellFixedFeeMinor = Number(input?.sellFixedFeeMinor);
  const buyMarkupPct = Number(input?.buyMarkupPct);
  return {
    sellMarkupPct:
      Number.isFinite(sellMarkupPct) && sellMarkupPct >= 0
        ? sellMarkupPct
        : DEFAULT_GIFT_CARD_MARGINS.sellMarkupPct,
    sellFixedFeeMinor:
      Number.isFinite(sellFixedFeeMinor) && sellFixedFeeMinor >= 0
        ? Math.round(sellFixedFeeMinor)
        : DEFAULT_GIFT_CARD_MARGINS.sellFixedFeeMinor,
    buyMarkupPct:
      Number.isFinite(buyMarkupPct) && buyMarkupPct >= 0
        ? buyMarkupPct
        : DEFAULT_GIFT_CARD_MARGINS.buyMarkupPct,
  };
}

/** Apply Bitajo sell profit to a partner settlement amount (minor units). */
export function applyGiftCardSellMargin(
  settlementMinor: bigint,
  margins?: Partial<OpsRatesConfig["giftCardMargins"]> | null,
): bigint {
  const m = normalizeGiftCardMargins(margins);
  let out = settlementMinor;
  if (m.sellMarkupPct > 0) {
    const cut = BigInt(Math.round(Number(out) * (m.sellMarkupPct / 100)));
    out -= cut;
  }
  if (m.sellFixedFeeMinor > 0) {
    out -= BigInt(m.sellFixedFeeMinor);
  }
  return out < 0n ? 0n : out;
}

/** Inflate buy cost by Bitajo buy margin (minor units). */
export function applyGiftCardBuyMargin(
  costMinor: bigint,
  margins?: Partial<OpsRatesConfig["giftCardMargins"]> | null,
): bigint {
  const m = normalizeGiftCardMargins(margins);
  if (m.buyMarkupPct <= 0) return costMinor;
  const bump = BigInt(Math.round(Number(costMinor) * (m.buyMarkupPct / 100)));
  return costMinor + bump;
}

export type OpsPromoConfig = {
  referral: {
    referrerRewardUsdMinor: number;
    newUserRewardUsdMinor: number;
    qualifyingTradeUsdMinor: number;
    live: boolean;
  };
  codes: Array<{
    code: string;
    offer: string;
    used: number;
    cap: number;
    endsAt: string;
    status: "Live" | "Scheduled" | "Ended";
  }>;
  broadcasts: Array<{
    id: string;
    title: string;
    message: string;
    audience: string;
    channels: string[];
    sendAt: string;
    status: "scheduled" | "sent";
    createdAt: string;
  }>;
  updatedAt: string;
};

export type OpsBillsRouting = {
  categories: Array<{
    category: string;
    primary: string;
    fallback: string;
    commission: string;
    enabled: boolean;
  }>;
  updatedAt: string;
};

export type OpsPlatformSettings = {
  switches: {
    cryptoBuySell: boolean;
    nairaWithdrawals: boolean;
    giftCardTrades: boolean;
    virtualCards: boolean;
    newSignups: boolean;
    maintenanceMode: boolean;
  };
  limitsNgn: Array<{
    tier: string;
    dailyMinor: number | null;
    monthlyMinor: number | null;
  }>;
  assets: string[];
  security: {
    requireStaff2fa: boolean;
    officeIpAllowList: boolean;
    twoPersonAboveMinor: number;
    sessionTimeoutMinutes: number;
  };
  updatedAt: string;
};

type OpsConfigFile = {
  rates: OpsRatesConfig;
  promos: OpsPromoConfig;
  bills: OpsBillsRouting;
  platform: OpsPlatformSettings;
};

const DATA_DIR = path.join(process.cwd(), ".data", "ops");
const STORE_PATH = path.join(DATA_DIR, "config.json");

function defaults(): OpsConfigFile {
  const now = new Date().toISOString();
  return {
    rates: {
      usdNgnBase: 1598,
      btcUsd: 96420,
      usdtUsd: 1,
      crypto: [
        { asset: "USDT", marketUsd: 1, buySpreadPct: 0.7, sellSpreadPct: 0.8, live: true },
        { asset: "USDC", marketUsd: 1, buySpreadPct: 0.7, sellSpreadPct: 0.8, live: true },
        { asset: "BTC", marketUsd: 96420, buySpreadPct: 0.9, sellSpreadPct: 1.0, live: true },
        { asset: "ETH", marketUsd: 3450, buySpreadPct: 0.9, sellSpreadPct: 1.0, live: true },
        { asset: "SOL", marketUsd: 178, buySpreadPct: 1.0, sellSpreadPct: 1.1, live: true },
      ],
      fx: [
        { pair: "USD / NGN", buy: 1611, sell: 1590 },
        { pair: "USD / GHS", buy: 15.62, sell: 15.21 },
      ],
      giftCards: [
        { card: "Amazon", country: "USA", type: "E-code", rateNgnPerUsd: 1180, active: true },
        { card: "Apple", country: "USA", type: "Physical", rateNgnPerUsd: 1240, active: true },
        { card: "Steam", country: "USA", type: "E-code", rateNgnPerUsd: 1150, active: true },
      ],
      giftCardMargins: { ...DEFAULT_GIFT_CARD_MARGINS },
      fees: {
        ngnWithdrawalMinor: 5000,
        freeWithdrawalsPerMonth: 3,
        usdDepositFeePct: 1,
        cardCreationUsdMinor: 200,
        cardMonthlyUsdMinor: 100,
        cardFundingPct: 1,
      },
      updatedAt: now,
    },
    promos: {
      referral: {
        referrerRewardUsdMinor: 500,
        newUserRewardUsdMinor: 500,
        qualifyingTradeUsdMinor: 5000,
        live: true,
      },
      codes: [
        {
          code: "DETTY26",
          offer: "No sell fee up to $500",
          used: 1204,
          cap: 5000,
          endsAt: "2027-01-02",
          status: "Live",
        },
        {
          code: "CARD0",
          offer: "Free card creation",
          used: 612,
          cap: 1000,
          endsAt: "2026-12-31",
          status: "Live",
        },
      ],
      broadcasts: [],
      updatedAt: now,
    },
    bills: {
      categories: [
        { category: "Airtime", primary: "Provider A", fallback: "Provider B", commission: "3.0%", enabled: true },
        { category: "Data", primary: "Provider A", fallback: "Provider B", commission: "3.5%", enabled: true },
        { category: "Electricity", primary: "Provider B", fallback: "Provider C", commission: "₦100 flat", enabled: true },
        { category: "Cable TV", primary: "Provider B", fallback: "Provider A", commission: "1.5%", enabled: true },
        { category: "Betting", primary: "Provider C", fallback: "None", commission: "1.0%", enabled: false },
      ],
      updatedAt: now,
    },
    platform: {
      switches: {
        cryptoBuySell: true,
        nairaWithdrawals: true,
        giftCardTrades: true,
        virtualCards: true,
        newSignups: true,
        maintenanceMode: false,
      },
      limitsNgn: [
        { tier: "Tier 1", dailyMinor: 200_000_00, monthlyMinor: 1_000_000_00 },
        { tier: "Tier 2", dailyMinor: 5_000_000_00, monthlyMinor: 50_000_000_00 },
        { tier: "Tier 3", dailyMinor: 50_000_000_00, monthlyMinor: null },
      ],
      assets: [
        "BTC · Bitcoin, Lightning",
        "ETH · Ethereum",
        "USDT · TRC20, ERC20, BEP20, Solana",
        "USDC · ERC20, Solana",
        "SOL",
        "BNB · BEP20",
        "TRX",
      ],
      security: {
        requireStaff2fa: true,
        officeIpAllowList: true,
        twoPersonAboveMinor: 20_000_000_00,
        sessionTimeoutMinutes: 15,
      },
      updatedAt: now,
    },
  };
}

export function readOpsConfig(): OpsConfigFile {
  try {
    if (!existsSync(STORE_PATH)) return defaults();
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as Partial<OpsConfigFile>;
    const base = defaults();
    return {
      rates: {
        ...base.rates,
        ...(parsed.rates ?? {}),
        giftCardMargins: normalizeGiftCardMargins(
          (parsed.rates as Partial<OpsRatesConfig> | undefined)?.giftCardMargins ??
            base.rates.giftCardMargins,
        ),
        giftCards: parsed.rates?.giftCards ?? base.rates.giftCards,
        fees: { ...base.rates.fees, ...(parsed.rates?.fees ?? {}) },
        crypto: parsed.rates?.crypto ?? base.rates.crypto,
        fx: parsed.rates?.fx ?? base.rates.fx,
      },
      promos: {
        ...base.promos,
        ...(parsed.promos ?? {}),
        referral: { ...base.promos.referral, ...(parsed.promos?.referral ?? {}) },
        codes: parsed.promos?.codes ?? base.promos.codes,
        broadcasts: parsed.promos?.broadcasts ?? [],
      },
      bills: {
        ...base.bills,
        ...(parsed.bills ?? {}),
        categories: parsed.bills?.categories ?? base.bills.categories,
      },
      platform: {
        ...base.platform,
        ...(parsed.platform ?? {}),
        switches: { ...base.platform.switches, ...(parsed.platform?.switches ?? {}) },
        limitsNgn: parsed.platform?.limitsNgn ?? base.platform.limitsNgn,
        assets: parsed.platform?.assets ?? base.platform.assets,
        security: { ...base.platform.security, ...(parsed.platform?.security ?? {}) },
      },
    };
  } catch {
    return defaults();
  }
}

export function writeOpsConfig(config: OpsConfigFile) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(config, null, 2), "utf8");
}
