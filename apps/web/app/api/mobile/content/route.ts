import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getUiStringDefaults, t } from "@/lib/cms/ui-strings";
import { readStringOverrides } from "@/lib/cms/strings-store";
import {
  prismaExtrasAvailable,
  prismaGetUiStringOverrides,
} from "@/lib/cms/prisma-extras";

export const runtime = "nodejs";

type QuickActionSeed = {
  id: string;
  placement: "home" | "more" | "actionsSheet";
  labelKey?: string;
  label?: string;
  iconKey: string;
  route: string;
  order: number;
  visible: boolean;
};

const DEFAULT_QUICK_ACTIONS: QuickActionSeed[] = [
  { id: "buy", placement: "home", labelKey: "mobile.home.buy", iconKey: "plus", route: "/convert", order: 1, visible: true },
  { id: "sell", placement: "home", labelKey: "mobile.home.sell", iconKey: "minus", route: "/withdraw", order: 2, visible: true },
  { id: "send", placement: "home", labelKey: "mobile.home.send", iconKey: "send", route: "/send", order: 3, visible: true },
  { id: "swap", placement: "home", labelKey: "mobile.home.swap", iconKey: "swap", route: "/convert", order: 4, visible: true },
  { id: "giftcards", placement: "home", labelKey: "mobile.home.giftcards", iconKey: "gift", route: "/gift-cards", order: 5, visible: true },
  { id: "bills", placement: "home", labelKey: "mobile.home.bills", iconKey: "bolt", route: "/bills", order: 6, visible: true },
  { id: "save", placement: "home", labelKey: "mobile.home.save", iconKey: "piggy", route: "/savings", order: 7, visible: true },
  { id: "more", placement: "home", labelKey: "mobile.home.more", iconKey: "more", route: "/more-services", order: 8, visible: true },
  { id: "qa-buy", placement: "actionsSheet", labelKey: "mobile.home.buy", iconKey: "plus", route: "/convert", order: 1, visible: true },
  { id: "qa-sell", placement: "actionsSheet", labelKey: "mobile.home.sell", iconKey: "minus", route: "/withdraw", order: 2, visible: true },
  { id: "qa-swap", placement: "actionsSheet", labelKey: "mobile.home.swap", iconKey: "swap", route: "/convert", order: 3, visible: true },
  { id: "qa-send", placement: "actionsSheet", labelKey: "mobile.home.send", iconKey: "send", route: "/send", order: 4, visible: true },
  { id: "qa-receive", placement: "actionsSheet", label: "Receive", iconKey: "receive", route: "/deposit", order: 5, visible: true },
  { id: "qa-scan", placement: "actionsSheet", label: "Scan", iconKey: "qr", route: "/history", order: 6, visible: true },
];

const DEFAULT_ONBOARDING = [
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
];

const DEFAULT_CONFIG = {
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
};

async function loadOverrides(): Promise<Record<string, string>> {
  let overrides = readStringOverrides();
  if (Object.keys(overrides).length === 0 && (await prismaExtrasAvailable())) {
    overrides = await prismaGetUiStringOverrides();
  }
  return overrides;
}

function mobileStrings(overrides: Record<string, string>) {
  const defaults = getUiStringDefaults();
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(defaults)) {
    if (!key.startsWith("mobile.")) continue;
    out[key] = overrides[key] ?? value;
  }
  return out;
}

function contentHash(payload: unknown) {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 16);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const since = url.searchParams.get("since");
  const overrides = await loadOverrides();
  const strings = mobileStrings(overrides);

  const quickActions = DEFAULT_QUICK_ACTIONS.map((a) => ({
    id: a.id,
    placement: a.placement,
    label: a.label ?? t(a.labelKey ?? a.id, a.id),
    iconKey: a.iconKey,
    route: a.route,
    order: a.order,
    visible: a.visible,
  }));

  const body = {
    strings,
    media: {} as Record<string, unknown>,
    onboarding: DEFAULT_ONBOARDING,
    quickActions,
    banners: [] as unknown[],
    giftCards: [] as unknown[],
    billers: [] as unknown[],
    assets: [] as unknown[],
    legal: [] as unknown[],
    faq: [] as unknown[],
    config: DEFAULT_CONFIG,
  };

  const hash = contentHash(body);
  if (since && since === hash) {
    return new NextResponse(null, { status: 304 });
  }

  return NextResponse.json(
    { hash, ...body },
    {
      headers: {
        "Cache-Control": "public, max-age=60",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
