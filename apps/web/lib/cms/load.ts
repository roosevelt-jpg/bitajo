import { DEFAULT_GLOBALS } from "./globals";
import { LEGAL_DOCS, SEED_PAGES } from "./seed/pages";
import type { CmsGlobals, CmsPage } from "./types";

/** Load a published marketing page from seed (Prisma hydrate comes next). */
export function loadPage(slug: string): CmsPage | null {
  const page = SEED_PAGES[slug];
  if (!page || page.status !== "PUBLISHED") return null;
  return {
    ...page,
    sections: page.sections
      .filter((s) => s.visible)
      .slice()
      .sort((a, b) => a.order - b.order),
  };
}

export function listPublishedPages(): Array<{ slug: string; title: string }> {
  return Object.values(SEED_PAGES)
    .filter((p) => p.status === "PUBLISHED")
    .map((p) => ({ slug: p.slug, title: p.title }));
}

export function loadGlobals(): CmsGlobals {
  return DEFAULT_GLOBALS;
}

export function loadLegal(slug: string) {
  return LEGAL_DOCS[slug] ?? null;
}

export function listLegal() {
  return Object.values(LEGAL_DOCS).map((d) => ({ slug: d.slug, title: d.title }));
}

/** Sample FX used by ticker/calculator until live pricing API is wired. */
export const SAMPLE_PX: Record<string, number> = {
  BTC: 96420,
  ETH: 3418,
  USDT: 1,
  USDC: 1,
  SOL: 212.4,
  BNB: 610,
  TRX: 0.24,
  USD: 1,
};

export const SAMPLE_NGN = 1598;
