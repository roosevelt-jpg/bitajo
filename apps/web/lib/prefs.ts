"use client";

export type DashboardAccent = "cobalt" | "teal" | "lime" | "sunset" | "ink";
export type AppLocale = "en" | "fr" | "ha" | "tw";

const ACCENT_KEY = "sawa_dashboard_accent";
const LOCALE_KEY = "sawa_locale";
const PROFILE_KEY = "sawa_profile_details";

export type LocalProfile = {
  displayName: string;
  handle: string;
  phone: string;
};

export const ACCENT_PRESETS: Record<
  DashboardAccent,
  { label: string; brand: string; brandDeep: string; brandSoft: string }
> = {
  cobalt: { label: "Cobalt", brand: "#2433ff", brandDeep: "#1520c9", brandSoft: "#e8eaff" },
  teal: { label: "Teal", brand: "#0d9488", brandDeep: "#0f766e", brandSoft: "#ccfbf1" },
  lime: { label: "Lime", brand: "#65a30d", brandDeep: "#4d7c0f", brandSoft: "#ecfccb" },
  sunset: { label: "Sunset", brand: "#ea580c", brandDeep: "#c2410c", brandSoft: "#ffedd5" },
  ink: { label: "Ink", brand: "#1e293b", brandDeep: "#0f172a", brandSoft: "#e2e8f0" },
};

export const LOCALES: Array<{ code: AppLocale; label: string }> = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "ha", label: "Hausa" },
  { code: "tw", label: "Twi" },
];

export function loadAccent(): DashboardAccent {
  if (typeof window === "undefined") return "cobalt";
  const value = window.localStorage.getItem(ACCENT_KEY) as DashboardAccent | null;
  return value && value in ACCENT_PRESETS ? value : "cobalt";
}

export function saveAccent(accent: DashboardAccent) {
  window.localStorage.setItem(ACCENT_KEY, accent);
  applyAccent(accent);
}

export function applyAccent(accent: DashboardAccent = loadAccent()) {
  if (typeof document === "undefined") return;
  const preset = ACCENT_PRESETS[accent];
  const root = document.documentElement;
  root.style.setProperty("--brand", preset.brand);
  root.style.setProperty("--brand-deep", preset.brandDeep);
  root.style.setProperty("--brand-soft", preset.brandSoft);
  root.dataset.accent = accent;
}

export function loadLocale(): AppLocale {
  if (typeof window === "undefined") return "en";
  const value = window.localStorage.getItem(LOCALE_KEY) as AppLocale | null;
  return LOCALES.some((item) => item.code === value) ? (value as AppLocale) : "en";
}

export function saveLocale(locale: AppLocale) {
  window.localStorage.setItem(LOCALE_KEY, locale);
  if (typeof document !== "undefined") document.documentElement.lang = locale;
}

export function loadLocalProfile(): LocalProfile {
  if (typeof window === "undefined") {
    return { displayName: "", handle: "", phone: "" };
  }
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return { displayName: "", handle: "", phone: "" };
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    return {
      displayName: parsed.displayName ?? "",
      handle: parsed.handle ?? "",
      phone: parsed.phone ?? "",
    };
  } catch {
    return { displayName: "", handle: "", phone: "" };
  }
}

export function saveLocalProfile(profile: LocalProfile) {
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}
