import {
  getStoredPage,
  listRevisions as listFileRevisions,
  listStoredPages,
  restoreRevision as restoreFileRevision,
  saveStoredPage,
  type CmsRevision,
} from "./file-store";
import {
  prismaAvailable,
  prismaGetPage,
  prismaListPages,
  prismaListRevisions,
  prismaSavePage,
} from "./prisma-store";
import type { CmsPage } from "./types";

export async function storageMode(): Promise<"file" | "prisma"> {
  return (await prismaAvailable()) ? "prisma" : "file";
}

export async function repoGetPage(slug: string): Promise<CmsPage | null> {
  const fromDb = await prismaGetPage(slug);
  if (fromDb) return fromDb;
  return getStoredPage(slug);
}

export async function repoListPages(): Promise<CmsPage[]> {
  if (await prismaAvailable()) {
    const pages = await prismaListPages();
    if (pages.length > 0) return pages;
  }
  return listStoredPages();
}

export async function repoSavePage(
  page: CmsPage,
  opts?: { note?: string; actorId?: string },
): Promise<{ page: CmsPage; revision: CmsRevision; storage: "file" | "prisma" }> {
  const db = await prismaSavePage(page, opts);
  // Always mirror to file so sync marketing loadPage keeps working without await.
  const file = saveStoredPage(page, opts);
  if (db) {
    return { page: db.page, revision: db.revision, storage: "prisma" };
  }
  return { page: file.page, revision: file.revision, storage: "file" };
}

export async function repoListRevisions(slug: string): Promise<CmsRevision[]> {
  if (await prismaAvailable()) {
    const rows = await prismaListRevisions(slug);
    if (rows.length > 0) return rows;
  }
  return listFileRevisions(slug);
}

export async function repoRestore(
  slug: string,
  revisionId: string,
): Promise<{ page: CmsPage; storage: "file" | "prisma" } | null> {
  const revs = await repoListRevisions(slug);
  const hit = revs.find((r) => r.id === revisionId);
  if (!hit) {
    const file = restoreFileRevision(slug, revisionId);
    return file ? { page: file, storage: "file" } : null;
  }
  const saved = await repoSavePage(
    { ...hit.snapshot, slug },
    { note: `Restored ${revisionId}` },
  );
  return { page: saved.page, storage: saved.storage };
}
