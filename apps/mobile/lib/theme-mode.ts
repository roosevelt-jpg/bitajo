import { Appearance } from "react-native";
import { kvGet, kvSet } from "@/lib/kv";
import { colors, dark, light, type ThemeColors } from "@/lib/theme";

const KEY = "color-scheme";
type Scheme = "light" | "dark" | "system";

let scheme: Scheme = "light";
const listeners = new Set<() => void>();

function resolve(s: Scheme): ThemeColors {
  if (s === "system") {
    return Appearance.getColorScheme() === "dark" ? dark : light;
  }
  return s === "dark" ? dark : light;
}

function apply(palette: ThemeColors) {
  Object.assign(colors, palette, {
    mint: palette.lime,
    sand: palette.brand,
    panel: palette.surface,
    border: palette.line,
    text: palette.ink,
    danger: palette.down,
  });
  listeners.forEach((l) => l());
}

export function getColorScheme(): Scheme {
  return scheme;
}

export function isDarkTheme(): boolean {
  const p = resolve(scheme);
  return p.bg === dark.bg;
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function hydrateTheme(): Promise<Scheme> {
  const saved = (await kvGet(KEY)) as Scheme | null;
  if (saved === "light" || saved === "dark" || saved === "system") {
    scheme = saved;
  }
  apply(resolve(scheme));
  return scheme;
}

export async function setColorScheme(next: Scheme): Promise<void> {
  scheme = next;
  apply(resolve(next));
  await kvSet(KEY, next);
}
