import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";

export type MediaVersion = {
  id: string;
  url: string;
  createdAt: string;
  createdById: string;
};

export type MediaAsset = {
  key: string;
  url: string;
  defaultUrl: string;
  mime: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  alt: string;
  folder: string;
  tags: string[];
  isSeeded: boolean;
  usage: string[];
  versions: MediaVersion[];
  updatedAt: string;
};

type MediaFile = { assets: Record<string, MediaAsset> };

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "media.json");
const UPLOAD_DIR = path.join(process.cwd(), "public", "cms-uploads");
const SEED_DIR = path.join(process.cwd(), "public", "cms-media", "seed");

/** Media keys: dotted segments only — no slashes, dots-as-path, or traversal. */
const MEDIA_KEY_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

export function assertSafeMediaKey(key: string): string {
  const trimmed = key.trim();
  if (
    !trimmed ||
    !MEDIA_KEY_RE.test(trimmed) ||
    trimmed.includes("..") ||
    trimmed.includes("/") ||
    trimmed.includes("\\") ||
    trimmed.includes("\0")
  ) {
    throw new Error("Invalid media key");
  }
  return trimmed;
}

function mediaFileSlug(key: string): string {
  return assertSafeMediaKey(key).replace(/\./g, "_");
}

/** Strip active content from uploaded SVGs (scripts, handlers, dangerous URLs). */
export function sanitizeSvgMarkup(raw: string): string {
  let out = raw;
  out = out.replace(
    /<\s*(script|foreignObject|iframe|object|embed|link|meta|image)(\s[^>]*)?>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    "",
  );
  out = out.replace(
    /<\s*(script|foreignObject|iframe|object|embed|link|meta)(\s[^>]*)?\/?\s*>/gi,
    "",
  );
  out = out.replace(/\son[a-zA-Z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/g, "");
  out = out.replace(
    /(href|xlink:href|src|data)\s*=\s*(["'])\s*(javascript|data|vbscript)\s*:/gi,
    "$1=$2#blocked:",
  );
  out = out.replace(/<\s*!DOCTYPE[\s\S]*?>/gi, "");
  out = out.replace(/<\s*!ENTITY[\s\S]*?>/gi, "");
  return out;
}

const SEED_DEFS: Array<{
  key: string;
  folder: string;
  alt: string;
  tags: string[];
  usage: string[];
  color: string;
  label: string;
}> = [
  {
    key: "home.hero.phone",
    folder: "marketing",
    alt: "Sawa app — wallets with USD, USDT, cedis and naira",
    tags: ["hero", "marketing", "wallet"],
    usage: ["Home › Hero › Wallet"],
    color: "#2433ff",
    label: "wallet",
  },
  {
    key: "home.hero.rates",
    folder: "marketing",
    alt: "Convert USDT to Cedis and Naira at live rates",
    tags: ["hero", "marketing", "rates"],
    usage: ["Home › Hero › Rates"],
    color: "#2433ff",
    label: "rates",
  },
  {
    key: "home.hero.card",
    folder: "marketing",
    alt: "Sawa virtual USD Visa card",
    tags: ["hero", "marketing", "card"],
    usage: ["Home › Hero › Card"],
    color: "#2433ff",
    label: "card",
  },
  {
    key: "home.hero.crypto",
    folder: "marketing",
    alt: "Crypto markets and MoMo cash out",
    tags: ["hero", "marketing", "crypto"],
    usage: ["Home › Hero › Crypto"],
    color: "#2433ff",
    label: "crypto",
  },
  {
    key: "home.hero.giftcards",
    folder: "marketing",
    alt: "Gift cards, MoMo airtime and bill pay",
    tags: ["hero", "marketing", "giftcards"],
    usage: ["Home › Hero › Gift cards"],
    color: "#2433ff",
    label: "gifts",
  },
  {
    key: "card.hero.visual",
    folder: "cards",
    alt: "Sawa virtual Visa card in cobalt",
    tags: ["card", "hero"],
    usage: ["Card › Hero", "Home › Card spotlight"],
    color: "#2433ff",
    label: "card",
  },
  {
    key: "card.visual.cobalt",
    folder: "cards",
    alt: "Cobalt virtual card",
    tags: ["card"],
    usage: ["Card designs"],
    color: "#2433ff",
    label: "cobalt",
  },
  {
    key: "coin.btc",
    folder: "coins",
    alt: "Bitcoin",
    tags: ["coin", "btc", "mobile"],
    usage: ["Rates", "Assets", "Mobile › Markets"],
    color: "#f7931a",
    label: "BTC",
  },
  {
    key: "coin.usdt",
    folder: "coins",
    alt: "Tether USDT",
    tags: ["coin", "usdt", "mobile"],
    usage: ["Rates", "Assets", "Mobile › Markets"],
    color: "#26a17b",
    label: "USDT",
  },
  {
    key: "coin.eth",
    folder: "coins",
    alt: "Ethereum",
    tags: ["coin", "eth", "mobile"],
    usage: ["Rates", "Mobile › Markets"],
    color: "#627eea",
    label: "ETH",
  },
  {
    key: "giftcard.amazon",
    folder: "giftcards",
    alt: "Amazon USA gift card",
    tags: ["giftcard"],
    usage: ["Gift cards", "Marketing"],
    color: "#131921",
    label: "amazon",
  },
  {
    key: "giftcard.apple",
    folder: "giftcards",
    alt: "Apple Gift Card",
    tags: ["giftcard"],
    usage: ["Gift cards", "Marketing"],
    color: "#000000",
    label: "apple",
  },
  {
    key: "giftcard.google",
    folder: "giftcards",
    alt: "Google Play gift card",
    tags: ["giftcard"],
    usage: ["Gift cards", "Marketing"],
    color: "#202124",
    label: "google",
  },
  {
    key: "giftcard.steam",
    folder: "giftcards",
    alt: "Steam Wallet gift card",
    tags: ["giftcard"],
    usage: ["Gift cards", "Marketing"],
    color: "#1b2838",
    label: "steam",
  },
  {
    key: "giftcard.xbox",
    folder: "giftcards",
    alt: "Xbox gift card",
    tags: ["giftcard"],
    usage: ["Gift cards", "Marketing"],
    color: "#107c10",
    label: "xbox",
  },
  {
    key: "giftcard.nike",
    folder: "giftcards",
    alt: "Nike gift card",
    tags: ["giftcard"],
    usage: ["Gift cards", "Marketing"],
    color: "#111111",
    label: "nike",
  },
  {
    key: "auth.side.panel",
    folder: "auth",
    alt: "Auth side panel visual",
    tags: ["auth"],
    usage: ["Login", "Sign up"],
    color: "#0b0d17",
    label: "auth",
  },
  // Mobile CMS keys — published to GET /api/mobile/content as remote urls
  {
    key: "mobile.intro.1.visual",
    folder: "mobile",
    alt: "Sell crypto, get naira in minutes",
    tags: ["mobile", "onboarding"],
    usage: ["Mobile › Onboarding 1"],
    color: "#2433ff",
    label: "hold",
  },
  {
    key: "mobile.intro.2.visual",
    folder: "mobile",
    alt: "A US account in your pocket",
    tags: ["mobile", "onboarding"],
    usage: ["Mobile › Onboarding 2"],
    color: "#0b0d17",
    label: "cashout",
  },
  {
    key: "mobile.intro.3.visual",
    folder: "mobile",
    alt: "A dollar card that just works",
    tags: ["mobile", "onboarding"],
    usage: ["Mobile › Onboarding 3"],
    color: "#d6ff3c",
    label: "spend",
  },
  {
    key: "mobile.kyc.selfie.frame",
    folder: "mobile",
    alt: "Selfie capture frame",
    tags: ["mobile", "kyc"],
    usage: ["Mobile › KYC selfie"],
    color: "#2433ff",
    label: "selfie",
  },
  {
    key: "mobile.kyc.id.frame",
    folder: "mobile",
    alt: "ID capture frame",
    tags: ["mobile", "kyc"],
    usage: ["Mobile › KYC ID"],
    color: "#0b0d17",
    label: "ID",
  },
  {
    key: "mobile.empty.history",
    folder: "mobile",
    alt: "No transactions yet",
    tags: ["mobile", "empty"],
    usage: ["Mobile › History empty"],
    color: "#eef0ff",
    label: "empty",
  },
  {
    key: "logo.mark",
    folder: "brand",
    alt: "Sawa mark",
    tags: ["brand", "mobile"],
    usage: ["Mobile › Brand", "Web › Logo"],
    color: "#2433ff",
    label: "Sawa",
  },
];

function svgFor(label: string, color: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
  <rect width="1600" height="1000" fill="${color}"/>
  <text x="800" y="520" text-anchor="middle" fill="#ffffff" font-family="Manrope,Arial,sans-serif" font-size="72" font-weight="800">${label}</text>
</svg>`;
}

/** Hero product keys ship committed mockup SVGs — never regenerate as word placeholders. */
const PRESERVE_SEED_KEYS = new Set([
  "home.hero.phone",
  "home.hero.rates",
  "home.hero.card",
  "home.hero.crypto",
  "home.hero.giftcards",
  "card.hero.visual",
  "giftcard.amazon",
  "giftcard.apple",
  "giftcard.google",
  "giftcard.steam",
  "giftcard.xbox",
  "giftcard.nike",
  "logo.mark",
]);

function isPlaceholderSeedSvg(raw: string): boolean {
  const text = raw.replace(/\s+/g, " ");
  // Tiny single-word label artboards from the early seed generator.
  return (
    text.length < 800 &&
    /font-size="72"/.test(text) &&
    /<(text)[^>]*>[^<]{1,24}<\/text>/.test(text)
  );
}

function ensureSeedFiles() {
  mkdirSync(SEED_DIR, { recursive: true });
  for (const def of SEED_DEFS) {
    const file = path.join(SEED_DIR, `${def.key.replace(/\./g, "_")}.svg`);
    if (!existsSync(file)) {
      if (PRESERVE_SEED_KEYS.has(def.key)) {
        // Rich mockups must be present in public/cms-media/seed — skip word stub.
        continue;
      }
      writeFileSync(file, svgFor(def.label, def.color), "utf8");
      continue;
    }
    // Replace leftover word placeholders for non-hero keys only when still stubby.
    if (!PRESERVE_SEED_KEYS.has(def.key)) {
      try {
        const raw = readFileSync(file, "utf8");
        if (isPlaceholderSeedSvg(raw) && raw.includes(`>${def.label}<`)) {
          // leave generic coins/icons as labeled tiles until redesigned
        }
      } catch {
        /* ignore */
      }
    }
  }
}

function seedAssets(): Record<string, MediaAsset> {
  ensureSeedFiles();
  const now = new Date().toISOString();
  const out: Record<string, MediaAsset> = {};
  for (const def of SEED_DEFS) {
    const url = `/cms-media/seed/${def.key.replace(/\./g, "_")}.svg`;
    out[def.key] = {
      key: def.key,
      url,
      defaultUrl: url,
      mime: "image/svg+xml",
      width: 1600,
      height: 1000,
      sizeBytes: 0,
      alt: def.alt,
      folder: def.folder,
      tags: def.tags,
      isSeeded: true,
      usage: def.usage,
      versions: [],
      updatedAt: now,
    };
  }
  return out;
}

function empty(): MediaFile {
  return { assets: seedAssets() };
}

export function readMediaStore(): MediaFile {
  try {
    ensureSeedFiles();
    if (!existsSync(STORE_PATH)) return empty();
    const parsed = JSON.parse(readFileSync(STORE_PATH, "utf8")) as MediaFile;
    const seeded = seedAssets();
    const assets = { ...seeded, ...(parsed.assets ?? {}) };
    // Keep seed defaults if missing fields
    for (const [key, seed] of Object.entries(seeded)) {
      if (!parsed.assets?.[key]) assets[key] = seed;
      else {
        assets[key] = {
          ...seed,
          ...parsed.assets[key],
          defaultUrl: seed.defaultUrl,
          isSeeded: true,
        };
      }
    }
    return { assets };
  } catch {
    return empty();
  }
}

function writeMediaStore(store: MediaFile) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

/** Upsert a single asset record into the file overlay (used after Prisma hydrate/save). */
export function putMediaAsset(asset: MediaAsset): MediaAsset {
  const store = readMediaStore();
  store.assets[asset.key] = asset;
  writeMediaStore(store);
  return asset;
}

export function listMediaAssets(filter?: {
  q?: string;
  folder?: string;
  seeded?: "seeded" | "uploaded" | "all";
}): MediaAsset[] {
  const items = Object.values(readMediaStore().assets);
  return items
    .filter((a) => {
      if (filter?.folder && a.folder !== filter.folder) return false;
      if (filter?.seeded === "seeded" && !a.isSeeded) return false;
      if (filter?.seeded === "uploaded" && a.isSeeded && a.url === a.defaultUrl) return false;
      if (filter?.q) {
        const q = filter.q.toLowerCase();
        const hay = `${a.key} ${a.alt} ${a.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => a.key.localeCompare(b.key));
}

export function getMediaAsset(key: string): MediaAsset | null {
  try {
    return readMediaStore().assets[assertSafeMediaKey(key)] ?? null;
  } catch {
    return null;
  }
}

export function updateMediaMeta(
  key: string,
  patch: { alt?: string; tags?: string[] },
): MediaAsset | null {
  const safeKey = assertSafeMediaKey(key);
  const store = readMediaStore();
  const asset = store.assets[safeKey];
  if (!asset) return null;
  store.assets[safeKey] = {
    ...asset,
    alt: patch.alt ?? asset.alt,
    tags: patch.tags ?? asset.tags,
    updatedAt: new Date().toISOString(),
  };
  writeMediaStore(store);
  return store.assets[safeKey];
}

export function replaceMediaAsset(input: {
  key: string;
  buffer: Buffer;
  mime: string;
  filename: string;
  alt?: string;
  actorId?: string;
}): MediaAsset {
  const safeKey = assertSafeMediaKey(input.key);
  const store = readMediaStore();
  const existing = store.assets[safeKey] ?? {
    key: safeKey,
    url: "",
    defaultUrl: "",
    mime: input.mime,
    width: null,
    height: null,
    sizeBytes: 0,
    alt: input.alt ?? safeKey,
    folder: "uploads",
    tags: [],
    isSeeded: false,
    usage: [],
    versions: [],
    updatedAt: new Date().toISOString(),
  };

  if (input.buffer.byteLength > 10 * 1024 * 1024) {
    throw new Error("File too large (max 10 MB)");
  }
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
  if (!allowed.includes(input.mime)) {
    throw new Error("Unsupported type — use JPG, PNG, WebP or SVG");
  }

  mkdirSync(UPLOAD_DIR, { recursive: true });
  const ext =
    input.mime === "image/svg+xml"
      ? "svg"
      : input.mime === "image/png"
        ? "png"
        : input.mime === "image/webp"
          ? "webp"
          : "jpg";
  const versionId = `mv_${randomBytes(6).toString("hex")}`;
  const fileName = `${mediaFileSlug(safeKey)}_${versionId}.${ext}`;
  const abs = path.resolve(UPLOAD_DIR, fileName);
  const uploadRoot = path.resolve(UPLOAD_DIR);
  if (abs !== uploadRoot && !abs.startsWith(uploadRoot + path.sep)) {
    throw new Error("Invalid media path");
  }
  const rel = `/cms-uploads/${fileName}`;

  let body = input.buffer;
  if (input.mime === "image/svg+xml") {
    body = Buffer.from(sanitizeSvgMarkup(body.toString("utf8")), "utf8");
  }
  writeFileSync(abs, body);

  const versions = [...existing.versions];
  if (existing.url && existing.url !== existing.defaultUrl) {
    versions.unshift({
      id: `mv_${randomBytes(4).toString("hex")}`,
      url: existing.url,
      createdAt: existing.updatedAt,
      createdById: input.actorId ?? "cms-editor",
    });
  }

  const next: MediaAsset = {
    ...existing,
    key: safeKey,
    url: rel,
    mime: input.mime,
    sizeBytes: body.byteLength,
    alt: input.alt ?? existing.alt,
    defaultUrl: existing.defaultUrl || rel,
    isSeeded: existing.isSeeded || Boolean(existing.defaultUrl),
    versions: versions.slice(0, 20),
    updatedAt: new Date().toISOString(),
  };
  // First upload of non-seeded: defaultUrl locks to first file
  if (!existing.defaultUrl) next.defaultUrl = rel;

  store.assets[safeKey] = next;
  writeMediaStore(store);
  return next;
}

export function resetMediaAsset(key: string): MediaAsset | null {
  const safeKey = assertSafeMediaKey(key);
  const store = readMediaStore();
  const asset = store.assets[safeKey];
  if (!asset) return null;
  if (!asset.defaultUrl) throw new Error("No default to restore");
  if (asset.url !== asset.defaultUrl) {
    asset.versions.unshift({
      id: `mv_${randomBytes(4).toString("hex")}`,
      url: asset.url,
      createdAt: asset.updatedAt,
      createdById: "cms-editor",
    });
  }
  asset.url = asset.defaultUrl;
  asset.updatedAt = new Date().toISOString();
  store.assets[safeKey] = asset;
  writeMediaStore(store);
  return asset;
}

export function restoreMediaVersion(key: string, versionId: string): MediaAsset | null {
  const safeKey = assertSafeMediaKey(key);
  const store = readMediaStore();
  const asset = store.assets[safeKey];
  if (!asset) return null;
  const ver = asset.versions.find((v) => v.id === versionId);
  if (!ver) return null;
  if (asset.url !== ver.url) {
    asset.versions.unshift({
      id: `mv_${randomBytes(4).toString("hex")}`,
      url: asset.url,
      createdAt: asset.updatedAt,
      createdById: "cms-editor",
    });
  }
  asset.url = ver.url;
  asset.updatedAt = new Date().toISOString();
  store.assets[safeKey] = asset;
  writeMediaStore(store);
  return asset;
}
