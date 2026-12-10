#!/usr/bin/env node
/**
 * Explicit CMS content reset — wipes admin overlays so seed defaults return.
 * Does NOT run on normal seed/demo. Usage: pnpm seed:reset-content
 *
 * Clears:
 *   - apps/web/.data/cms/* (pages, media meta, strings, collections, audit)
 *   - apps/web/public/cms-uploads/* (uploaded replacements; keeps seed/)
 *   - Prisma Cms* rows when DATABASE_URL is set (optional --skip-db)
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const webRoot = path.join(root, "apps", "web");
const cmsData = path.join(webRoot, ".data", "cms");
const uploads = path.join(webRoot, "public", "cms-uploads");
const skipDb = process.argv.includes("--skip-db");

function wipeDirContents(dir, { keep = [] } = {}) {
  if (!existsSync(dir)) return 0;
  let n = 0;
  for (const name of readdirSync(dir)) {
    if (keep.includes(name)) continue;
    rmSync(path.join(dir, name), { recursive: true, force: true });
    n += 1;
  }
  return n;
}

mkdirSync(cmsData, { recursive: true });
const removedFiles = wipeDirContents(cmsData);
mkdirSync(uploads, { recursive: true });
const removedUploads = wipeDirContents(uploads, { keep: [".gitkeep"] });
writeFileSync(path.join(uploads, ".gitkeep"), "", "utf8");

console.log(`CMS file overlay cleared (${removedFiles} entries in .data/cms).`);
console.log(`Uploads cleared (${removedUploads} entries; seed media untouched).`);

async function resetPrisma() {
  if (skipDb) {
    console.log("Skipped Prisma (--skip-db).");
    return;
  }
  if (!process.env.DATABASE_URL) {
    console.log("No DATABASE_URL — file overlay only.");
    return;
  }
  try {
    const { createRequire } = await import("node:module");
    const requireFromWeb = createRequire(path.join(webRoot, "package.json"));
    const { PrismaClient } = requireFromWeb("@bitajo/db");
    const prisma = new PrismaClient();
    // Order: versions → assets / sections / revisions → pages / strings / globals / faqs / help / legal
    const counts = {};
    counts.cmsMediaVersion = (await prisma.cmsMediaVersion.deleteMany({})).count;
    counts.cmsMediaAsset = (await prisma.cmsMediaAsset.deleteMany({})).count;
    counts.cmsSection = (await prisma.cmsSection.deleteMany({})).count;
    counts.cmsPageRevision = (await prisma.cmsPageRevision.deleteMany({})).count;
    counts.cmsPage = (await prisma.cmsPage.deleteMany({})).count;
    counts.cmsUiString = (await prisma.cmsUiString.deleteMany({})).count;
    counts.cmsGlobalSetting = (await prisma.cmsGlobalSetting.deleteMany({})).count;
    counts.cmsFaq = (await prisma.cmsFaq.deleteMany({})).count;
    counts.cmsHelpArticle = (await prisma.cmsHelpArticle.deleteMany({})).count;
    counts.cmsHelpCategory = (await prisma.cmsHelpCategory.deleteMany({})).count;
    counts.cmsLegalDoc = (await prisma.cmsLegalDoc.deleteMany({})).count;
    await prisma.$disconnect();
    console.log("Prisma Cms* rows deleted:", counts);
  } catch (err) {
    console.error("Prisma reset failed (file overlay still cleared):", err.message ?? err);
    process.exitCode = 1;
  }
}

await resetPrisma();
console.log("Done. Marketing pages now fall back to in-code seed defaults.");
