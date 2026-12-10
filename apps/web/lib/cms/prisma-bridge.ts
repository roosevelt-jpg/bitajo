/**
 * Prisma CMS bridge.
 * When DATABASE_URL is set, repository dual-writes pages + extras
 * (globals, UI strings, media, collections) and mirrors to the file overlay
 * for sync SSR reads.
 */
export const CMS_PRISMA_READY = Boolean(process.env.DATABASE_URL);

export function cmsStorageMode(): "file" | "prisma+file" {
  return CMS_PRISMA_READY ? "prisma+file" : "file";
}
