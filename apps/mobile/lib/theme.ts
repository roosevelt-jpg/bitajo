/** Design tokens ported from design/bitajo-mobile/assets/bitajo.css */

export const light = {
  bg: "#ffffff",
  surface: "#f4f5fb",
  surface2: "#e9ebf5",
  line: "#e1e4ef",
  ink: "#0b0d17",
  muted: "#596075",
  brand: "#2433ff",
  brandDeep: "#1520c9",
  brandSoft: "#e8eaff",
  onBrand: "#ffffff",
  lime: "#d6ff3c",
  limeInk: "#0b0d17",
  up: "#0b8a4c",
  upSoft: "#e3f6ec",
  down: "#d92d46",
  downSoft: "#fde8eb",
  warn: "#b76e00",
  warnSoft: "#fff3dd",
} as const;

export const dark = {
  bg: "#0a0c14",
  surface: "#121522",
  surface2: "#1a1e2e",
  line: "#252a3c",
  ink: "#f1f3fa",
  muted: "#99a1b8",
  brand: "#5664ff",
  brandDeep: "#2433ff",
  brandSoft: "#1b2150",
  onBrand: "#ffffff",
  lime: "#d6ff3c",
  limeInk: "#0b0d17",
  up: "#3fdc8b",
  upSoft: "#12301f",
  down: "#ff6b7f",
  downSoft: "#3a1820",
  warn: "#ffb547",
  warnSoft: "#3a2a10",
} as const;

/** Mutable string palette so light/dark can share one `colors` object. */
export type ThemeColors = { -readonly [K in keyof typeof light]: string };

/** Active palette — light matches the prototype default. */
export const colors: ThemeColors & {
  /** @deprecated alias → brand */
  mint: string;
  /** @deprecated alias → brand */
  sand: string;
  /** @deprecated alias → surface */
  panel: string;
  /** @deprecated alias → line */
  border: string;
  /** @deprecated alias → ink */
  text: string;
  /** @deprecated alias → down */
  danger: string;
} = {
  ...light,
  mint: light.lime,
  sand: light.brand,
  panel: light.surface,
  border: light.line,
  text: light.ink,
  danger: light.down,
};

export const radius = {
  sm: 12,
  md: 14,
  lg: 16,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
} as const;

export const fonts = {
  display: "Manrope_700Bold",
  displaySemi: "Manrope_600SemiBold",
  displayExtra: "Manrope_800ExtraBold",
  text: "Inter_400Regular",
  textMed: "Inter_500Medium",
  textSemi: "Inter_600SemiBold",
  textBold: "Inter_700Bold",
} as const;
