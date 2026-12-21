import {
  getLegalDoc,
  listFaqs,
  listHelpCategories,
  listLegalDocs,
} from "./collections-store";
import { DEFAULT_GLOBALS } from "./globals";
import { getStoredGlobals, getStoredPage, listStoredPages, saveStoredGlobals } from "./file-store";
import { prismaGetGlobals } from "./prisma-extras";
import { repoGetPage, repoListPages } from "./repository";
import { DEFAULT_HERO_BACKGROUNDS } from "./hero-backgrounds";
import { rewriteDeveloperDocsCopy } from "./rewrite-developer-docs";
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

/** Fill missing hero photos on stored/admin overlays from seed defaults. */
function withHeroBackgroundDefaults(page: CmsPage): CmsPage {
  return {
    ...page,
    sections: page.sections.map((section) => {
      const def = DEFAULT_HERO_BACKGROUNDS[section.key];
      if (!def) return section;
      const hasImage =
        typeof section.data.backgroundImage === "string" &&
        section.data.backgroundImage.trim().length > 0;
      if (hasImage) return section;
      return {
        ...section,
        data: {
          ...section.data,
          backgroundImage: def.src,
          heroTone: section.data.heroTone ?? def.tone,
          ...(section.key === "help.header" && !section.data.align
            ? { align: "center" }
            : {}),
        },
      };
    }),
  };
}

/** Pull new seed sections (e.g. globeMap) into older admin overlays. */
function withMissingSeedSections(page: CmsPage, seed: CmsPage | undefined): CmsPage {
  if (!seed) return page;
  const keys = new Set(page.sections.map((s) => s.key));
  const missing = seed.sections.filter((s) => !keys.has(s.key));
  if (missing.length === 0) return page;
  return {
    ...page,
    sections: [
      ...page.sections,
      ...missing.map((s) => ({ ...s, data: { ...s.data } })),
    ],
  };
}

/** Prefer persisted overlay, else seed. */
export function loadPageRaw(slug: string): CmsPage | null {
  const seed = SEED_PAGES[slug];
  const stored = getStoredPage(slug);
  if (stored) {
    return withHeroBackgroundDefaults(
      withMissingSeedSections(clonePage(stored), seed),
    );
  }
  return seed ? withHeroBackgroundDefaults(clonePage(seed)) : null;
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

function publishablePage(page: CmsPage): CmsPage | null {
  if (page.status !== "PUBLISHED") return null;
  return {
    ...page,
    sections: page.sections
      .filter((s) => s.visible)
      .slice()
      .sort((a, b) => a.order - b.order),
  };
}

/** Public page load that prefers the database copy used in production. */
export async function loadPageLive(slug: string): Promise<CmsPage | null> {
  const fromDb = await repoGetPage(slug);
  if (fromDb) {
    const seed = SEED_PAGES[slug];
    const page = publishablePage(
      withHeroBackgroundDefaults(withMissingSeedSections(clonePage(fromDb), seed)),
    );
    return page ? rewriteDeveloperDocsCopy(page) : null;
  }
  const page = loadPage(slug);
  return page ? rewriteDeveloperDocsCopy(page) : null;
}

export async function loadPageForEditLive(slug: string): Promise<CmsPage | null> {
  const fromDb = await repoGetPage(slug);
  if (fromDb) {
    return {
      ...fromDb,
      sections: fromDb.sections.slice().sort((a, b) => a.order - b.order),
    };
  }
  return loadPageForEdit(slug);
}

export async function listAllCmsPagesLive(): Promise<Array<{ slug: string; title: string; status: CmsPage["status"] }>> {
  const bySlug = new Map<string, CmsPage>();
  for (const p of Object.values(SEED_PAGES)) bySlug.set(p.slug, p);
  for (const p of listStoredPages()) bySlug.set(p.slug, p);
  for (const p of await repoListPages()) bySlug.set(p.slug, p);
  return [...bySlug.values()].map((p) => ({
    slug: p.slug,
    title: p.title,
    status: p.status,
  }));
}

export function loadGlobals(): CmsGlobals {
  const stored = getStoredGlobals();
  if (!stored) return rewriteDeveloperDocsCopy(structuredClone(DEFAULT_GLOBALS));
  return rewriteDeveloperDocsCopy({
    ...DEFAULT_GLOBALS,
    ...stored,
    header: { ...DEFAULT_GLOBALS.header, ...stored.header },
    announcement: {
      ...DEFAULT_GLOBALS.announcement!,
      ...(stored.announcement ?? {}),
      messages:
        stored.announcement?.messages?.length
          ? stored.announcement.messages
          : DEFAULT_GLOBALS.announcement?.messages,
      endsAt:
        stored.announcement?.endsAt &&
        stored.announcement.endsAt >= new Date().toISOString().slice(0, 10)
          ? stored.announcement.endsAt
          : DEFAULT_GLOBALS.announcement?.endsAt,
    },
    footer: { ...DEFAULT_GLOBALS.footer, ...stored.footer },
    ctaBand: { ...DEFAULT_GLOBALS.ctaBand, ...stored.ctaBand },
    contact: { ...DEFAULT_GLOBALS.contact, ...stored.contact },
  });
}

/** Menu and site chrome for public pages, including production database saves. */
export async function loadGlobalsLive(): Promise<CmsGlobals> {
  const fromDb = await prismaGetGlobals();
  if (fromDb) saveStoredGlobals(fromDb);
  return loadGlobals();
}

export function loadLegal(slug: string) {
  const fromCollection = getLegalDoc(slug);
  const seed = LEGAL_DOCS[slug];
  if (fromCollection && fromCollection.status === "PUBLISHED") {
    const sections =
      seed && legalLooksThin(fromCollection.sections)
        ? seed.sections
        : fromCollection.sections;
    return {
      slug: fromCollection.slug,
      title: fromCollection.title,
      sections,
      version: fromCollection.version,
      effectiveAt: fromCollection.effectiveAt,
    };
  }
  return seed
    ? { slug: seed.slug, title: seed.title, sections: seed.sections }
    : null;
}

function legalLooksThin(sections: Array<{ heading: string; body: string }>) {
  const total = sections.reduce((n, s) => n + s.body.trim().length, 0);
  return (
    sections.length < 5 ||
    total < 900 ||
    sections.some(
      (s) => /placeholder|lorem ipsum|todo\b/i.test(s.body) || s.body.trim().length < 48,
    )
  );
}

export function listLegal() {
  const docs = listLegalDocs().filter((d) => d.status === "PUBLISHED");
  if (docs.length > 0) {
    return docs.map((d) => ({ slug: d.slug, title: d.title }));
  }
  return Object.values(LEGAL_DOCS).map((d) => ({ slug: d.slug, title: d.title }));
}

export function loadFaqItems(opts?: { homeOnly?: boolean }) {
  return listFaqs({ homeOnly: opts?.homeOnly, visibleOnly: true }).map((f) => ({
    question: f.question,
    answer: f.answer,
  }));
}

export function loadHelpCategoryItems() {
  return listHelpCategories().map((c) => ({
    iconKey: c.iconKey,
    title: c.title,
    subtitle: c.subtitle,
    slug: c.slug,
  }));
}

export { SAMPLE_NGN, SAMPLE_PX } from "./samples";
