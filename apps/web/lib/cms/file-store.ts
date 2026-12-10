import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CmsGlobals, CmsPage } from "./types";

export type CmsRevision = {
  id: string;
  note: string;
  createdAt: string;
  createdById: string;
  snapshot: CmsPage;
};

type StoreFile = {
  pages: Record<string, CmsPage>;
  revisions: Record<string, CmsRevision[]>;
  globals?: CmsGlobals | null;
};

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const STORE_PATH = path.join(DATA_DIR, "pages.json");

function empty(): StoreFile {
  return { pages: {}, revisions: {}, globals: null };
}

export function readStore(): StoreFile {
  try {
    if (!existsSync(STORE_PATH)) return empty();
    const raw = readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as StoreFile;
    return {
      pages: parsed.pages ?? {},
      revisions: parsed.revisions ?? {},
      globals: parsed.globals ?? null,
    };
  } catch {
    return empty();
  }
}

export function writeStore(store: StoreFile) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

export function getStoredPage(slug: string): CmsPage | null {
  return readStore().pages[slug] ?? null;
}

export function listStoredPages(): CmsPage[] {
  return Object.values(readStore().pages);
}

export function saveStoredPage(
  page: CmsPage,
  opts?: { note?: string; actorId?: string },
): { page: CmsPage; revision: CmsRevision } {
  const store = readStore();
  const revision: CmsRevision = {
    id: `rev_${Date.now().toString(36)}`,
    note: opts?.note ?? "Saved",
    createdAt: new Date().toISOString(),
    createdById: opts?.actorId ?? "cms-editor",
    snapshot: page,
  };
  store.pages[page.slug] = page;
  const list = store.revisions[page.slug] ?? [];
  list.unshift(revision);
  store.revisions[page.slug] = list.slice(0, 50);
  writeStore(store);
  return { page, revision };
}

export function listRevisions(slug: string): CmsRevision[] {
  return readStore().revisions[slug] ?? [];
}

export function restoreRevision(slug: string, revisionId: string): CmsPage | null {
  const store = readStore();
  const rev = (store.revisions[slug] ?? []).find((r) => r.id === revisionId);
  if (!rev) return null;
  return saveStoredPage(
    { ...rev.snapshot, slug },
    { note: `Restored ${revisionId}`, actorId: "cms-editor" },
  ).page;
}

export function getStoredGlobals(): CmsGlobals | null {
  return readStore().globals ?? null;
}

export function saveStoredGlobals(globals: CmsGlobals): CmsGlobals {
  const store = readStore();
  store.globals = globals;
  writeStore(store);
  return globals;
}
