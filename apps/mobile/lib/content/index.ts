import { kvGetJson, kvSetJson } from "@/lib/kv";
import {
  CONTENT_HASH,
  DEFAULT_BANNERS,
  DEFAULT_CONFIG,
  DEFAULT_MEDIA,
  DEFAULT_ONBOARDING,
  DEFAULT_QUICK_ACTIONS,
  DEFAULT_STRINGS,
  type MediaAsset,
  type MobileAppConfig,
  type MobileBanner,
  type OnboardingSlide,
  type QuickAction,
} from "./defaults";

export type { MediaAsset };

type ContentBundle = {
  hash: string;
  strings: Record<string, string>;
  media: Record<string, MediaAsset>;
  onboarding: OnboardingSlide[];
  quickActions: QuickAction[];
  banners: MobileBanner[];
  config: MobileAppConfig;
};

const CACHE_KEY = "mobile-content-v2";

let cache: ContentBundle = {
  hash: CONTENT_HASH,
  strings: { ...DEFAULT_STRINGS },
  media: { ...DEFAULT_MEDIA },
  onboarding: [...DEFAULT_ONBOARDING],
  quickActions: [...DEFAULT_QUICK_ACTIONS],
  banners: [...DEFAULT_BANNERS],
  config: { ...DEFAULT_CONFIG, featureFlags: { ...DEFAULT_CONFIG.featureFlags } },
};

const WEB_URL =
  (typeof process !== "undefined" && process.env?.EXPO_PUBLIC_WEB_URL) ||
  "http://localhost:3000";

export function t(key: string, vars?: Record<string, string | number>): string {
  const raw = cache.strings[key] ?? DEFAULT_STRINGS[key] ?? key;
  if (!vars) return raw;
  return Object.entries(vars).reduce(
    (s, [k, v]) => s.replace(new RegExp(`\\{${k}\\}`, "g"), String(v)),
    raw,
  );
}

const FLAG_BY_ROUTE: Record<string, string> = {
  "/buy": "buy",
  "/sell": "sell",
  "/swap": "swap",
  "/gift-cards": "giftcards",
  "/giftcards": "giftcards",
  "/bills": "bills",
  "/savings": "savings",
  "/paylinks": "paylinks",
  "/card-create": "cards",
  "/cards": "cards",
};

export function useQuickActions(placement: QuickAction["placement"]): QuickAction[] {
  const flags = cache.config.featureFlags;
  return cache.quickActions
    .filter((a) => a.placement === placement && a.visible)
    .filter((a) => {
      const flag = FLAG_BY_ROUTE[a.route];
      if (!flag) return true;
      return flags[flag] !== false;
    })
    .sort((a, b) => a.order - b.order);
}

/** True when a product surface is enabled in AppConfig. */
export function isFeatureEnabled(flag: string): boolean {
  return cache.config.featureFlags[flag] !== false;
}

export function useOnboarding(): OnboardingSlide[] {
  return cache.onboarding.filter((s) => s.visible).sort((a, b) => a.order - b.order);
}

export function useBanner(placement: MobileBanner["placement"]): MobileBanner | null {
  return (
    cache.banners
      .filter((b) => b.placement === placement && b.visible)
      .sort((a, b) => a.order - b.order)[0] ?? null
  );
}

export function useAppConfig(): MobileAppConfig {
  return cache.config;
}

export function getAppConfig(): MobileAppConfig {
  return cache.config;
}

export function getMedia(key: string): MediaAsset {
  return cache.media[key] ?? DEFAULT_MEDIA[key] ?? { alt: key };
}

export function useMedia(key: string): MediaAsset {
  return getMedia(key);
}

export function getContentHash() {
  return cache.hash;
}

/** Merge a remote content payload into the in-memory cache. */
export function applyContent(bundle: Partial<ContentBundle> & { hash?: string }) {
  if (bundle.strings) cache.strings = { ...DEFAULT_STRINGS, ...bundle.strings };
  if (bundle.media) cache.media = { ...DEFAULT_MEDIA, ...bundle.media };
  if (bundle.onboarding) cache.onboarding = bundle.onboarding;
  if (bundle.quickActions) cache.quickActions = bundle.quickActions;
  if (bundle.banners) cache.banners = bundle.banners;
  if (bundle.config) cache.config = bundle.config;
  if (bundle.hash) cache.hash = bundle.hash;
  void kvSetJson(CACHE_KEY, {
    hash: cache.hash,
    strings: cache.strings,
    media: cache.media,
    onboarding: cache.onboarding,
    quickActions: cache.quickActions,
    banners: cache.banners,
    config: cache.config,
  } satisfies ContentBundle);
}

/** Restore last published CMS payload before network sync. */
export async function hydrateCachedContent(): Promise<boolean> {
  const saved = await kvGetJson<ContentBundle>(CACHE_KEY);
  if (!saved?.hash) return false;
  applyContent(saved);
  return true;
}

export async function syncMobileContent(): Promise<"ok" | "cached" | "offline"> {
  try {
    const url = `${WEB_URL}/api/mobile/content?locale=en&since=${encodeURIComponent(cache.hash)}`;
    const res = await fetch(url);
    if (res.status === 304) return "cached";
    if (!res.ok) return "offline";
    const body = (await res.json()) as ContentBundle;
    applyContent(body);
    return "ok";
  } catch {
    return "offline";
  }
}
