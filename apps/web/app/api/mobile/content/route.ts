import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getUiStringDefaults } from "@/lib/cms/ui-strings";
import { readStringOverrides } from "@/lib/cms/strings-store";
import { readMobileCms } from "@/lib/cms/mobile-store";
import { readMediaStore } from "@/lib/cms/media-store";
import {
  prismaExtrasAvailable,
  prismaGetUiStringOverrides,
  prismaReplaceStaleUiStrings,
} from "@/lib/cms/prisma-extras";

/** Older published start-screen copy. A stored override that still matches is replaced by the current default. */
const STALE_START_SCREENS: Record<string, string> = {
  "mobile.splash.cta": "Get started",
  "mobile.welcome.headline": "Dollars, crypto, and cedis — one Sawa wallet.",
  "mobile.welcome.lead": "Open a free account in minutes. Clear rates. Local cash-out.",
  "mobile.onboarding.continue": "Continue",
  "mobile.otp.title": "Enter the code",
  "mobile.otp.sent": "Sent by SMS to {phone}",
  "mobile.otp.resendIn": "Resend code in 0:{secs}",
  "mobile.otp.resend": "Resend code",
  "mobile.usd.sandbox": "Sandbox: simulate inbound USD",
  "mobile.legal.note": "Policies open in your browser and can be updated by admin.",
  "mobile.deposit.lead": "Get a local virtual account number, or simulate a credit in sandbox.",
  "mobile.move.deposit.sub": "Local VA or simulate credit",
  "mobile.spend.usd.sub": "Receive account + simulate inbound",
  "mobile.business.createOrg": "Create sandbox org",
  "mobile.business.sandbox": "sandbox",
  "mobile.more.link.business.sub": "Orgs, KYB, API keys, webhooks",
  "mobile.business.lead": "Organizations, KYB, API keys, and webhooks for merchants.",
};

export const runtime = "nodejs";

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
    const override = overrides[key];
    out[key] = override && override !== STALE_START_SCREENS[key] ? override : value;
  }
  return out;
}

async function refreshStaleStartScreens(overrides: Record<string, string>) {
  const defaults = getUiStringDefaults();
  const replacements = Object.entries(STALE_START_SCREENS)
    .filter(([key, stale]) => overrides[key] === stale && defaults[key] && defaults[key] !== stale)
    .map(([key, stale]) => ({ key, stale, next: defaults[key] }));
  if (replacements.length === 0) return;
  await prismaReplaceStaleUiStrings(replacements);
}

function contentHash(payload: unknown) {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 16);
}

function siteOrigin(req: Request): string {
  const env =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.WEB_URL;
  if (env) return env.replace(/\/$/, "");
  return new URL(req.url).origin;
}

function absoluteUrl(origin: string, url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  const path = url.startsWith("/") ? url : `/${url}`;
  return `${origin}${path}`;
}

/** Publish CMS media assets the mobile app knows about (absolute urls). */
function mobileMedia(req: Request) {
  const origin = siteOrigin(req);
  const assets = readMediaStore().assets;
  const out: Record<
    string,
    { url?: string; width?: number; height?: number; alt?: string; blurhash?: string }
  > = {};

  const includeKey = (key: string) =>
    key.startsWith("mobile.") ||
    key.startsWith("logo.") ||
    key.startsWith("coin.") ||
    key.startsWith("giftcard.");

  for (const [key, asset] of Object.entries(assets)) {
    if (!includeKey(key) || !asset.url) continue;
    out[key] = {
      url: absoluteUrl(origin, asset.url),
      width: asset.width ?? undefined,
      height: asset.height ?? undefined,
      alt: asset.alt,
    };
  }

  // Case aliases so mobile DEFAULT_MEDIA keys resolve seeded lowercase coins too.
  const aliases: Record<string, string> = {
    "coin.BTC": "coin.btc",
    "coin.USDT": "coin.usdt",
    "coin.ETH": "coin.eth",
  };
  for (const [mobileKey, seedKey] of Object.entries(aliases)) {
    if (out[mobileKey]?.url) continue;
    const seed = assets[seedKey];
    if (!seed?.url) continue;
    out[mobileKey] = {
      url: absoluteUrl(origin, seed.url),
      width: seed.width ?? undefined,
      height: seed.height ?? undefined,
      alt: seed.alt,
    };
  }

  return out;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const since = url.searchParams.get("since");
  const overrides = await loadOverrides();
  await refreshStaleStartScreens(overrides);
  const strings = mobileStrings(overrides);
  const mobile = readMobileCms();
  const media = mobileMedia(req);

  const body = {
    strings,
    media,
    onboarding: mobile.onboarding,
    quickActions: mobile.quickActions,
    banners: mobile.banners,
    giftCards: [] as unknown[],
    billers: [] as unknown[],
    assets: [] as unknown[],
    legal: [] as unknown[],
    faq: [] as unknown[],
    config: mobile.config,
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
