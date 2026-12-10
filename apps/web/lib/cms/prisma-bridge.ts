/**
 * Prisma CMS bridge (optional).
 *
 * When DATABASE_URL is present, upsert CmsPage / CmsSection / CmsPageRevision
 * and prefer DB over the file overlay in load.ts. Until then the file store at
 * `.data/cms/pages.json` is the persistence layer; API responses report
 * `storage: "file"` or `"prisma-pending"`.
 */
export const CMS_PRISMA_READY = Boolean(process.env.DATABASE_URL);

export function cmsStorageMode(): "file" | "prisma-pending" {
  return CMS_PRISMA_READY ? "prisma-pending" : "file";
}
