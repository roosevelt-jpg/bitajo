import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getUiStringDefaults } from "@/lib/cms/ui-strings";
import { readStringOverrides } from "@/lib/cms/strings-store";
import { readMobileCms } from "@/lib/cms/mobile-store";
import {
  prismaExtrasAvailable,
  prismaGetUiStringOverrides,
} from "@/lib/cms/prisma-extras";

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
  const mobile = readMobileCms();

  // Media keys are filled when CMS media assets are published for mobile.*;
  // empty object keeps apps on bundled DEFAULT_MEDIA placeholders.
  const media: Record<
    string,
    { url?: string; width?: number; height?: number; alt?: string; blurhash?: string }
  > = {};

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
