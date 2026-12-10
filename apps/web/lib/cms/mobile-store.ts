import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "mobile.json");

export type MobileQuickAction = {
  id: string;
  placement: "home" | "more" | "actionsSheet";
  label: string;
  iconKey: string;
  route: string;
  order: number;
  visible: boolean;
  minAppVersion?: string;
};

export type MobileOnboardingSlide = {
  id: string;
  order: number;
  title: string;
  body: string;
  visible: boolean;
  imageKey?: string;
};

export type MobileAppConfig = {
  minSupportedVersion: string;
  latestVersion: string;
  forceUpdateMessage: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  featureFlags: Record<string, boolean>;
  supportHours: string;
  iosStoreUrl?: string;
  androidStoreUrl?: string;
};

export type MobileBanner = {
  id: string;
  placement: "mobile.home" | "mobile.cards" | "mobile.giftcards";
  title: string;
  body: string;
  route?: string;
  tone?: "brand" | "lime" | "warn";
  visible: boolean;
  order: number;
};

export type MobileCmsState = {
  onboarding: MobileOnboardingSlide[];
  quickActions: MobileQuickAction[];
  banners: MobileBanner[];
  config: MobileAppConfig;
};

export const MOBILE_ROUTES = [
  "/buy",
  "/sell",
  "/swap",
  "/send",
  "/receive/USDT",
  "/scan",
  "/add-money",
  "/deposit",
  "/withdraw",
  "/convert",
  "/gift-cards",
  "/giftcards",
  "/bills",
  "/airtime",
  "/data",
  "/electricity",
  "/cable-tv",
  "/betting",
  "/internet",
  "/savings",
  "/paylinks",
  "/markets",
  "/usd",
  "/usd-account",
  "/cards",
  "/card-create",
  "/send-crypto",
  "/send-tag",
  "/send-bank",
  "/deposit-ngn",
  "/kyc-intro",
  "/history",
  "/notifications",
  "/more-services",
  "/referrals",
  "/support",
  "/settings",
] as const;

export const DEFAULT_MOBILE_STATE: MobileCmsState = {
  onboarding: [
    {
      id: "1",
      order: 1,
      title: "Hold dollars and crypto",
      body: "One balance for USD, USDT, BTC and more — priced in naira or cedis.",
      visible: true,
    },
    {
      id: "2",
      order: 2,
      title: "Cash out in minutes",
      body: "Sell to your local bank with clear rates and fees up front.",
      visible: true,
    },
    {
      id: "3",
      order: 3,
      title: "Cards, bills and gift cards",
      body: "Spend online, pay bills, and trade gift cards from the same app.",
      visible: true,
    },
  ],
  quickActions: [
    { id: "buy", placement: "home", label: "Buy", iconKey: "plus", route: "/buy", order: 1, visible: true },
    { id: "sell", placement: "home", label: "Sell", iconKey: "minus", route: "/sell", order: 2, visible: true },
    { id: "send", placement: "home", label: "Send", iconKey: "send", route: "/send", order: 3, visible: true },
    { id: "swap", placement: "home", label: "Swap", iconKey: "swap", route: "/swap", order: 4, visible: true },
    { id: "giftcards", placement: "home", label: "Gift cards", iconKey: "gift", route: "/gift-cards", order: 5, visible: true },
    { id: "bills", placement: "home", label: "Bills", iconKey: "bolt", route: "/bills", order: 6, visible: true },
    { id: "save", placement: "home", label: "Save", iconKey: "piggy", route: "/savings", order: 7, visible: true },
    { id: "more", placement: "home", label: "More", iconKey: "more", route: "/more-services", order: 8, visible: true },
    { id: "qa-buy", placement: "actionsSheet", label: "Buy", iconKey: "plus", route: "/buy", order: 1, visible: true },
    { id: "qa-sell", placement: "actionsSheet", label: "Sell", iconKey: "minus", route: "/sell", order: 2, visible: true },
    { id: "qa-swap", placement: "actionsSheet", label: "Swap", iconKey: "swap", route: "/swap", order: 3, visible: true },
    { id: "qa-send", placement: "actionsSheet", label: "Send", iconKey: "send", route: "/send", order: 4, visible: true },
    { id: "qa-receive", placement: "actionsSheet", label: "Receive", iconKey: "receive", route: "/receive/USDT", order: 5, visible: true },
    { id: "qa-scan", placement: "actionsSheet", label: "Scan", iconKey: "qr", route: "/scan", order: 6, visible: true },
  ],
  banners: [
    {
      id: "home-kyc",
      placement: "mobile.home",
      title: "Finish verification",
      body: "Unlock withdrawals and higher limits in about 5 minutes.",
      route: "/kyc-intro",
      tone: "brand",
      visible: true,
      order: 1,
    },
    {
      id: "cards-fund",
      placement: "mobile.cards",
      title: "Fund your card",
      body: "Top up from USDT in seconds.",
      route: "/card-fund",
      tone: "lime",
      visible: true,
      order: 1,
    },
    {
      id: "gc-rates",
      placement: "mobile.giftcards",
      title: "Stronger gift card rates",
      body: "Amazon and Apple trades clearing in under 15 minutes.",
      route: "/gift-cards",
      tone: "brand",
      visible: true,
      order: 1,
    },
  ],
  config: {
    minSupportedVersion: "1.0.0",
    latestVersion: "1.0.0",
    forceUpdateMessage: "Please update BITAJO to continue.",
    maintenanceMode: false,
    maintenanceMessage: "We're doing a quick upgrade. Try again shortly.",
    featureFlags: {
      buy: true,
      sell: true,
      swap: true,
      cards: true,
      giftcards: true,
      bills: true,
      savings: true,
      paylinks: true,
    },
    supportHours: "Mon–Sun 8:00–22:00 WAT",
    iosStoreUrl: "https://apps.apple.com/app/bitajo",
    androidStoreUrl: "https://play.google.com/store/apps/details?id=app.bitajo.mobile",
  },
};

export function readMobileCms(): MobileCmsState {
  try {
    if (!existsSync(STORE_PATH)) return structuredClone(DEFAULT_MOBILE_STATE);
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as Partial<MobileCmsState>;
    return {
      onboarding: parsed.onboarding?.length
        ? parsed.onboarding
        : structuredClone(DEFAULT_MOBILE_STATE.onboarding),
      quickActions: parsed.quickActions?.length
        ? parsed.quickActions
        : structuredClone(DEFAULT_MOBILE_STATE.quickActions),
      banners: parsed.banners?.length
        ? parsed.banners
        : structuredClone(DEFAULT_MOBILE_STATE.banners),
      config: {
        ...structuredClone(DEFAULT_MOBILE_STATE.config),
        ...(parsed.config ?? {}),
        featureFlags: {
          ...DEFAULT_MOBILE_STATE.config.featureFlags,
          ...(parsed.config?.featureFlags ?? {}),
        },
      },
    };
  } catch {
    return structuredClone(DEFAULT_MOBILE_STATE);
  }
}

export function writeMobileCms(state: MobileCmsState): MobileCmsState {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), "utf8");
  return state;
}
