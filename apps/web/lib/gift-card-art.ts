/** Retail-style partner gift card faces under public/cms-media/seed. */
export const GIFT_CARD_ART: Record<
  string,
  { src: string; accent: string; label: string }
> = {
  Amazon: {
    src: "/cms-media/seed/giftcard_amazon.svg",
    accent: "#ff9900",
    label: "Amazon",
  },
  Apple: {
    src: "/cms-media/seed/giftcard_apple.svg",
    accent: "#111111",
    label: "Apple",
  },
  "Google Play": {
    src: "/cms-media/seed/giftcard_google.svg",
    accent: "#4285f4",
    label: "Google Play",
  },
  Steam: {
    src: "/cms-media/seed/giftcard_steam.svg",
    accent: "#1b2838",
    label: "Steam",
  },
  Xbox: {
    src: "/cms-media/seed/giftcard_xbox.svg",
    accent: "#107c10",
    label: "Xbox",
  },
  Nike: {
    src: "/cms-media/seed/giftcard_nike.svg",
    accent: "#111111",
    label: "Nike",
  },
};

export function giftCardArtForBrand(brand: string) {
  const hit = GIFT_CARD_ART[brand];
  if (hit) return hit;
  const lower = brand.toLowerCase();
  for (const [key, value] of Object.entries(GIFT_CARD_ART)) {
    if (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
      return value;
    }
  }
  return {
    src: "/cms-media/seed/giftcard_amazon.svg",
    accent: "#2433ff",
    label: brand,
  };
}
