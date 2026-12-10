import {
  CONTENT_HASH,
  DEFAULT_CONFIG,
  DEFAULT_ONBOARDING,
  DEFAULT_QUICK_ACTIONS,
  DEFAULT_STRINGS,
  type MobileAppConfig,
  type OnboardingSlide,
  type QuickAction,
} from "./defaults";

type ContentBundle = {
  hash: string;
  strings: Record<string, string>;
  onboarding: OnboardingSlide[];
  quickActions: QuickAction[];
  config: MobileAppConfig;
};

let cache: ContentBundle = {
  hash: CONTENT_HASH,
  strings: { ...DEFAULT_STRINGS },
  onboarding: [...DEFAULT_ONBOARDING],
  quickActions: [...DEFAULT_QUICK_ACTIONS],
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

export function useQuickActions(placement: QuickAction["placement"]): QuickAction[] {
  return cache.quickActions
    .filter((a) => a.placement === placement && a.visible)
    .sort((a, b) => a.order - b.order);
}

export function useOnboarding(): OnboardingSlide[] {
  return cache.onboarding.filter((s) => s.visible).sort((a, b) => a.order - b.order);
}

export function useAppConfig(): MobileAppConfig {
  return cache.config;
}

export function getAppConfig(): MobileAppConfig {
  return cache.config;
}

export function getContentHash() {
  return cache.hash;
}

/** Merge a remote content payload into the in-memory cache. */
export function applyContent(bundle: Partial<ContentBundle> & { hash?: string }) {
  if (bundle.strings) cache.strings = { ...DEFAULT_STRINGS, ...bundle.strings };
  if (bundle.onboarding) cache.onboarding = bundle.onboarding;
  if (bundle.quickActions) cache.quickActions = bundle.quickActions;
  if (bundle.config) cache.config = bundle.config;
  if (bundle.hash) cache.hash = bundle.hash;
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
