import { DEFAULT_GLOBALS } from "./globals";
import { getStoredPage, listStoredPages } from "./file-store";
import { LEGAL_DOCS, SEED_PAGES } from "./seed/pages";
import type { CmsGlobals, CmsPage } from "./types";

function clonePage(page: CmsPage): CmsPage {
  return {
    ...page,
    seo: { ...page.seo },
    sections: page.sections.map((s) => ({
      ...s,
      data: { ...s.data },
    })),
  };
}

/** Prefer persisted overlay, else seed. */
export function loadPageRaw(slug: string): CmsPage | null {
  const stored = getStoredPage(slug);
  if (stored) return clonePage(stored);
  const seed = SEED_PAGES[slug];
  return seed ? clonePage(seed) : null;
}

/** Public marketing load — published + visible sections only. */
export function loadPage(slug: string): CmsPage | null {
  const page = loadPageRaw(slug);
  if (!page || page.status !== "PUBLISHED") return null;
  return {
    ...page,
    sections: page.sections
      .filter((s) => s.visible)
      .slice()
      .sort((a, b) => a.order - b.order),
  };
}

/** Admin editor load — includes drafts and hidden sections. */
export function loadPageForEdit(slug: string): CmsPage | null {
  const page = loadPageRaw(slug);
  if (!page) return null;
  return {
    ...page,
    sections: page.sections.slice().sort((a, b) => a.order - b.order),
  };
}

export function listPublishedPages(): Array<{ slug: string; title: string; status: CmsPage["status"] }> {
  const bySlug = new Map<string, CmsPage>();
  for (const p of Object.values(SEED_PAGES)) bySlug.set(p.slug, p);
  for (const p of listStoredPages()) bySlug.set(p.slug, p);
  return [...bySlug.values()]
    .filter((p) => p.status === "PUBLISHED")
    .map((p) => ({ slug: p.slug, title: p.title, status: p.status }));
}

export function listAllCmsPages(): Array<{ slug: string; title: string; status: CmsPage["status"] }> {
  const bySlug = new Map<string, CmsPage>();
  for (const p of Object.values(SEED_PAGES)) bySlug.set(p.slug, p);
  for (const p of listStoredPages()) bySlug.set(p.slug, p);
  return [...bySlug.values()].map((p) => ({
    slug: p.slug,
    title: p.title,
    status: p.status,
  }));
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
