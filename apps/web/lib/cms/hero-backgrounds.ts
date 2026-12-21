/** Default full-bleed hero photos by CMS section key (realistic topic imagery). */
export type HeroTone = "dark" | "light";

export type HeroBackgroundDefault = {
  src: string;
  tone: HeroTone;
  /** CSS background-position so faces and focal points stay clear of the copy. */
  position?: string;
};

export const DEFAULT_HERO_BACKGROUNDS: Record<string, HeroBackgroundDefault> = {
  "home.hero": {
    src: "/cms-media/seed/hero-home.jpg",
    tone: "dark",
  },
  "personal.header": {
    src: "/cms-media/seed/hero-personal.jpg",
    tone: "dark",
    position: "center 35%",
  },
  "business.hero": {
    src: "/cms-media/seed/hero-business.jpg",
    tone: "dark",
  },
  "rates.header": {
    src: "/cms-media/seed/hero-rates.jpg",
    tone: "dark",
  },
  "card.hero": {
    src: "/cms-media/seed/hero-card.jpg",
    tone: "dark",
  },
  "pricing.header": {
    src: "/cms-media/seed/hero-pricing.jpg",
    tone: "light",
  },
  "help.header": {
    src: "/cms-media/seed/hero-help.jpg",
    tone: "light",
    position: "center 72%",
  },
  "about.hero": {
    src: "/cms-media/seed/hero-about.jpg",
    tone: "dark",
  },
  "contact.header": {
    src: "/cms-media/seed/hero-help.jpg",
    tone: "light",
    position: "center 28%",
  },
};

export function resolveHeroBackground(
  sectionKey: string,
  data: Record<string, unknown>,
): { src: string; tone: HeroTone; position: string } | null {
  const fromData =
    typeof data.backgroundImage === "string" && data.backgroundImage.trim()
      ? data.backgroundImage.trim()
      : null;
  const def = DEFAULT_HERO_BACKGROUNDS[sectionKey];
  const src = fromData ?? def?.src ?? null;
  if (!src) return null;
  const toneRaw = data.heroTone;
  const tone: HeroTone =
    toneRaw === "light" || toneRaw === "dark"
      ? toneRaw
      : def?.tone ?? "dark";
  const position =
    typeof data.heroPosition === "string" && data.heroPosition.trim()
      ? data.heroPosition.trim()
      : def?.position ?? "center";
  return { src, tone, position };
}
