import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export type PromoKind =
  | "generic"
  | "first_time_bonus"
  | "transfer_fee_discount"
  | "sell_fee_waive"
  | "card_fee_waive";

export type PromoCode = {
  id: string;
  code: string;
  kind: PromoKind;
  title: string;
  description: string;
  /** Percent off transfer/sell fee when kind is discount. */
  discountPct: number;
  /** Flat USD bonus for first-time users (dollars). */
  bonusUsd: number;
  maxRedemptions: number;
  used: number;
  firstTimeOnly: boolean;
  startsAt: string;
  endsAt: string;
  status: "draft" | "live" | "ended";
};

export type PromosConfig = {
  firstTimeBonusUsd: number;
  firstTimeBonusEnabled: boolean;
  transferFeeDiscountPct: number;
  transferFeeDiscountEnabled: boolean;
  codes: PromoCode[];
  updatedAt: string;
};

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "promos.json");

function defaults(): PromosConfig {
  const now = new Date();
  const ends = new Date(now);
  ends.setMonth(ends.getMonth() + 3);
  return {
    firstTimeBonusUsd: 5,
    firstTimeBonusEnabled: true,
    transferFeeDiscountPct: 50,
    transferFeeDiscountEnabled: true,
    codes: [
      {
        id: "promo_welcome",
        code: "WELCOME5",
        kind: "first_time_bonus",
        title: "Welcome bonus",
        description: "$5 credit after first $50 convert",
        discountPct: 0,
        bonusUsd: 5,
        maxRedemptions: 10_000,
        used: 0,
        firstTimeOnly: true,
        startsAt: now.toISOString().slice(0, 10),
        endsAt: ends.toISOString().slice(0, 10),
        status: "live",
      },
      {
        id: "promo_xfer",
        code: "SEND50",
        kind: "transfer_fee_discount",
        title: "Half-off transfer fees",
        description: "50% off NGN/GHS transfer fees",
        discountPct: 50,
        bonusUsd: 0,
        maxRedemptions: 5_000,
        used: 0,
        firstTimeOnly: false,
        startsAt: now.toISOString().slice(0, 10),
        endsAt: ends.toISOString().slice(0, 10),
        status: "live",
      },
    ],
    updatedAt: now.toISOString(),
  };
}

export function readPromosConfig(): PromosConfig {
  try {
    if (!existsSync(STORE_PATH)) return defaults();
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as PromosConfig;
    const base = defaults();
    return {
      ...base,
      ...parsed,
      codes: Array.isArray(parsed.codes) ? parsed.codes : base.codes,
    };
  } catch {
    return defaults();
  }
}

export function writePromosConfig(patch: Partial<PromosConfig>): PromosConfig {
  const current = readPromosConfig();
  const next: PromosConfig = {
    ...current,
    ...patch,
    codes: patch.codes ?? current.codes,
    updatedAt: new Date().toISOString(),
  };
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(next, null, 2), "utf8");
  return next;
}
