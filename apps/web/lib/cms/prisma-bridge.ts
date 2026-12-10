/**
 * Prisma CMS bridge.
 * When DATABASE_URL is set, repository writes CmsPage/CmsSection/CmsPageRevision
 * and mirrors to the file overlay for sync SSR reads.
 */
export const CMS_PRISMA_READY = Boolean(process.env.DATABASE_URL);

export function cmsStorageMode(): "file" | "prisma-pending" {
  return CMS_PRISMA_READY ? "prisma-pending" : "file";
}
