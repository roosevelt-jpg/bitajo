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
  fx: Array<{
    pair: string;
    buy: number;
    sell: number;
    /** Customer-facing profit spread. Clamped to maxSpreadPct. */
    buySpreadPct: number;
    sellSpreadPct: number;
    /** Hard cap so a published spread cannot exceed this profit ceiling. */
    maxSpreadPct: number;
  }>;
  giftCards: Array<{
    card: string;
    country: string;
    type: string;
    rateNgnPerUsd: number;
    active: boolean;
  }>;
  /**
   * Sawa profit on gift-card trades (applied after partner quote).
   * Fail-closed defaults: non-zero sell + buy margins so missing config
   * never pays users partner face without Sawa take.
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
    /** Extra convert/FX fee in basis points, applied on top of spreads. */
    convertFeeBps: number;
    /** Bill-pay profit percent charged on top of the bill amount. */
    billFeePct: number;
  };
  updatedAt: string;
};

/** Fail-closed gift-card margin defaults (protect Sawa take). */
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

/** Apply Sawa sell profit to a partner settlement amount (minor units). */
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

/** Inflate buy cost by Sawa buy margin (minor units). */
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

let memory: OpsConfigFile | null = null;

export type OpsConfigDb = {
  $executeRawUnsafe: (query: string, ...values: unknown[]) => Promise<unknown>;
  $queryRaw: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
};

function clampSpread(spread: number, cap: number): number {
  const safeCap = Number.isFinite(cap) && cap >= 0 ? cap : 2.5;
  const safeSpread = Number.isFinite(spread) && spread >= 0 ? spread : 0;
  return Math.min(safeSpread, safeCap);
}

export function normalizeFxRows(
  rows: Array<Partial<OpsRatesConfig["fx"][number]> & { pair: string; buy: number; sell: number }> | undefined,
  fallback: OpsRatesConfig["fx"],
): OpsRatesConfig["fx"] {
  const source = rows?.length ? rows : fallback;
  return source.map((row, index) => {
    const base = fallback[index] ?? fallback[0]!;
    return {
      pair: row.pair,
      buy: Number(row.buy),
      sell: Number(row.sell),
      buySpreadPct: Number.isFinite(Number(row.buySpreadPct)) ? Number(row.buySpreadPct) : base.buySpreadPct,
      sellSpreadPct: Number.isFinite(Number(row.sellSpreadPct)) ? Number(row.sellSpreadPct) : base.sellSpreadPct,
      maxSpreadPct: Number.isFinite(Number(row.maxSpreadPct)) ? Number(row.maxSpreadPct) : base.maxSpreadPct,
    };
  });
}

function fxKey(pair: string): string {
  return pair.replace(/\s+/g, "").toUpperCase();
}

export function fxSpreadForPair(
  pair: string,
  side: "buy" | "sell",
  rates: Pick<OpsRatesConfig, "fx"> = readOpsConfig().rates,
): number {
  const key = fxKey(pair);
  const row =
    rates.fx.find((item) => fxKey(item.pair) === key) ??
    rates.fx.find((item) => {
      const [a, b] = key.split("/");
      return a && b && fxKey(item.pair) === `${b}/${a}`;
    });
  if (!row) return clampSpread(side === "buy" ? 0.8 : 0.9, 2.5);
  return clampSpread(side === "buy" ? row.buySpreadPct : row.sellSpreadPct, row.maxSpreadPct);
}

export function cryptoSpreadForAsset(
  asset: string,
  side: "buy" | "sell",
  rates: OpsRatesConfig = readOpsConfig().rates,
): number {
  const row = rates.crypto.find((item) => item.asset.toUpperCase() === asset.toUpperCase());
  if (!row) return side === "buy" ? 0.7 : 0.8;
  return side === "buy" ? row.buySpreadPct : row.sellSpreadPct;
}

/** Worsen the customer rate by the admin profit spread. */
export function applyRateSpread(rateScaled: bigint, spreadPct: number, side: "buy" | "sell"): bigint {
  const bps = BigInt(Math.max(0, Math.round(spreadPct * 100)));
  if (bps === 0n) return rateScaled;
  if (side === "buy") return (rateScaled * (10000n + bps)) / 10000n;
  const next = (rateScaled * (10000n - bps)) / 10000n;
  return next > 0n ? next : 1n;
}

export function convertFeeBps(rates: OpsRatesConfig = readOpsConfig().rates): number {
  const value = Number(rates.fees.convertFeeBps);
  return Number.isFinite(value) && value >= 0 ? Math.round(value) : 50;
}

export function billFeeMinor(amountMinor: bigint, rates: OpsRatesConfig = readOpsConfig().rates): bigint {
  const pct = Number(rates.fees.billFeePct);
  if (!Number.isFinite(pct) || pct <= 0) return 0n;
  return BigInt(Math.round(Number(amountMinor) * (pct / 100)));
}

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
        { pair: "USD / NGN", buy: 1611, sell: 1590, buySpreadPct: 0.8, sellSpreadPct: 0.9, maxSpreadPct: 2.5 },
        { pair: "USD / GHS", buy: 15.62, sell: 15.21, buySpreadPct: 0.8, sellSpreadPct: 0.9, maxSpreadPct: 2.5 },
        { pair: "NGN / GHS", buy: 0.0098, sell: 0.0094, buySpreadPct: 0.7, sellSpreadPct: 0.8, maxSpreadPct: 2.5 },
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
        convertFeeBps: 50,
        billFeePct: 1,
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

function mergeConfig(parsed: Partial<OpsConfigFile> | null): OpsConfigFile {
  const base = defaults();
  if (!parsed) return base;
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
        fx: normalizeFxRows(parsed.rates?.fx, base.rates.fx),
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
}

export function readOpsConfig(): OpsConfigFile {
  if (memory) return memory;
  try {
    if (!existsSync(STORE_PATH)) {
      memory = defaults();
      return memory;
    }
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as Partial<OpsConfigFile>;
    memory = mergeConfig(parsed);
    return memory;
  } catch {
    memory = defaults();
    return memory;
  }
}

export function writeOpsConfig(config: OpsConfigFile) {
  memory = config;
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(STORE_PATH, JSON.stringify(config, null, 2), "utf8");
  } catch {
    // Vercel and other read-only hosts keep the in-memory copy; Postgres persist is separate.
  }
}

export async function hydrateOpsConfig(db: OpsConfigDb): Promise<void> {
  try {
    const rows = (await db.$queryRaw`
      SELECT payload FROM "OpsConfig" WHERE id = 'default' LIMIT 1
    `) as Array<{ payload: unknown }>;
    const payload = rows[0]?.payload;
    if (!payload) return;
    const parsed = (typeof payload === "string" ? JSON.parse(payload) : payload) as Partial<OpsConfigFile>;
    memory = mergeConfig(parsed);
  } catch {
    // Table may not exist yet on first boot.
  }
}

export async function persistOpsConfig(db: OpsConfigDb): Promise<void> {
  const payload = JSON.stringify(readOpsConfig());
  await db.$executeRawUnsafe(
    `INSERT INTO "OpsConfig" ("id", "payload", "updatedAt")
     VALUES ('default', $1::jsonb, NOW())
     ON CONFLICT ("id") DO UPDATE SET "payload" = EXCLUDED."payload", "updatedAt" = NOW()`,
    payload,
  );
}
