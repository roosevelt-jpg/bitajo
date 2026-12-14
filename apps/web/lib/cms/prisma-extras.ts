/**
 * Prisma helpers for CMS globals, UI strings, media, and collections.
 * File overlay remains the sync SSR source of truth; saves dual-write here when DATABASE_URL is set.
 */

import type { CmsGlobals } from "./types";
import type { MediaAsset } from "./media-store";
import type { FaqItem, HelpCategory, LegalDoc } from "./collections-store";

type PrismaExtras = {
  cmsGlobalSetting: {
    findUnique: (args: unknown) => Promise<{ key: string; data: unknown; defaultData: unknown } | null>;
    upsert: (args: unknown) => Promise<unknown>;
  };
  cmsUiString: {
    findMany: (args?: unknown) => Promise<Array<{ key: string; value: string; defaultValue: string; description: string | null }>>;
    upsert: (args: unknown) => Promise<unknown>;
    update: (args: unknown) => Promise<unknown>;
    deleteMany: (args: unknown) => Promise<unknown>;
  };
  cmsMediaAsset: {
    findMany: (args?: unknown) => Promise<DbMedia[]>;
    findUnique: (args: unknown) => Promise<DbMedia | null>;
    upsert: (args: unknown) => Promise<DbMedia>;
  };
  cmsMediaVersion: {
    create: (args: unknown) => Promise<unknown>;
    deleteMany: (args: unknown) => Promise<unknown>;
  };
  cmsFaq: {
    findMany: (args?: unknown) => Promise<DbFaq[]>;
    deleteMany: (args?: unknown) => Promise<unknown>;
    createMany: (args: unknown) => Promise<unknown>;
  };
  cmsHelpCategory: {
    findMany: (args?: unknown) => Promise<DbHelp[]>;
    deleteMany: (args?: unknown) => Promise<unknown>;
    createMany: (args: unknown) => Promise<unknown>;
  };
  cmsLegalDoc: {
    findMany: (args?: unknown) => Promise<DbLegal[]>;
    findUnique: (args: unknown) => Promise<DbLegal | null>;
    upsert: (args: unknown) => Promise<unknown>;
  };
};

type DbMedia = {
  id: string;
  key: string;
  url: string;
  defaultUrl: string | null;
  mime: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  alt: string;
  folder: string;
  tags: string[];
  isSeeded: boolean;
  usage: unknown;
  updatedAt: Date;
  versions: Array<{ id: string; url: string; createdById: string; createdAt: Date }>;
};

type DbFaq = {
  id: string;
  category: string;
  question: string;
  answer: string;
  order: number;
  visible: boolean;
  showOnHome: boolean;
};

type DbHelp = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  iconKey: string;
  order: number;
};

type DbLegal = {
  slug: string;
  title: string;
  body: unknown;
  version: string;
  effectiveAt: Date;
  status: string;
};

let client: PrismaExtras | null | undefined;

async function getClient(): Promise<PrismaExtras | null> {
  if (!process.env.DATABASE_URL) return null;
  if (client !== undefined) return client;
  try {
    const mod = await import("@bitajo/db");
    client = new mod.PrismaClient() as unknown as PrismaExtras;
    return client;
  } catch {
    client = null;
    return null;
  }
}

export async function prismaExtrasAvailable(): Promise<boolean> {
  return Boolean(await getClient());
}

export async function prismaGetGlobals(): Promise<CmsGlobals | null> {
  const prisma = await getClient();
  if (!prisma) return null;
  const row = await prisma.cmsGlobalSetting.findUnique({ where: { key: "site" } });
  return row ? (row.data as CmsGlobals) : null;
}

export async function prismaSaveGlobals(globals: CmsGlobals): Promise<boolean> {
  const prisma = await getClient();
  if (!prisma) return false;
  await prisma.cmsGlobalSetting.upsert({
    where: { key: "site" },
    create: { key: "site", data: globals, defaultData: globals },
    update: { data: globals },
  });
  return true;
}

export async function prismaGetUiStringOverrides(): Promise<Record<string, string>> {
  const prisma = await getClient();
  if (!prisma) return {};
  const rows = await prisma.cmsUiString.findMany();
  const out: Record<string, string> = {};
  for (const r of rows) {
    if (r.value !== r.defaultValue) out[r.key] = r.value;
  }
  return out;
}

/** Replace a stored start-screen string only when it still holds the previous published copy. */
export async function prismaReplaceStaleUiStrings(
  replacements: Array<{ key: string; stale: string; next: string }>,
): Promise<void> {
  const prisma = await getClient();
  if (!prisma) return;
  const rows = await prisma.cmsUiString.findMany({
    where: { key: { in: replacements.map((item) => item.key) } },
  });
  const byKey = new Map(rows.map((row) => [row.key, row]));
  for (const item of replacements) {
    const row = byKey.get(item.key);
    if (!row || row.value !== item.stale) continue;
    await prisma.cmsUiString.update({
      where: { key: item.key },
      data: { value: item.next, defaultValue: item.next },
    });
  }
}

export async function prismaSaveUiStringOverrides(
  overrides: Record<string, string>,
  defaults: Record<string, string>,
): Promise<boolean> {
  const prisma = await getClient();
  if (!prisma) return false;
  for (const [key, defaultValue] of Object.entries(defaults)) {
    const value = overrides[key] ?? defaultValue;
    await prisma.cmsUiString.upsert({
      where: { key },
      create: { key, value, defaultValue, description: null },
      update: { value, defaultValue },
    });
  }
  // Drop keys no longer in defaults
  await prisma.cmsUiString.deleteMany({
    where: { key: { notIn: Object.keys(defaults) } },
  });
  return true;
}

function mediaFromDb(row: DbMedia): MediaAsset {
  return {
    key: row.key,
    url: row.url,
    defaultUrl: row.defaultUrl ?? row.url,
    mime: row.mime,
    width: row.width,
    height: row.height,
    sizeBytes: row.sizeBytes,
    alt: row.alt,
    folder: row.folder,
    tags: row.tags,
    isSeeded: row.isSeeded,
    usage: Array.isArray(row.usage) ? (row.usage as string[]) : [],
    versions: (row.versions ?? []).map((v) => ({
      id: v.id,
      url: v.url,
      createdAt: v.createdAt.toISOString(),
      createdById: v.createdById,
    })),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function prismaListMedia(): Promise<MediaAsset[]> {
  const prisma = await getClient();
  if (!prisma) return [];
  const rows = await prisma.cmsMediaAsset.findMany({
    include: { versions: { orderBy: { createdAt: "desc" }, take: 20 } },
    orderBy: { key: "asc" },
  });
  return rows.map(mediaFromDb);
}

export async function prismaSaveMediaAsset(asset: MediaAsset): Promise<boolean> {
  const prisma = await getClient();
  if (!prisma) return false;
  const upserted = await prisma.cmsMediaAsset.upsert({
    where: { key: asset.key },
    create: {
      key: asset.key,
      url: asset.url,
      defaultUrl: asset.defaultUrl,
      mime: asset.mime,
      width: asset.width,
      height: asset.height,
      sizeBytes: asset.sizeBytes,
      alt: asset.alt,
      folder: asset.folder,
      tags: asset.tags,
      isSeeded: asset.isSeeded,
      usage: asset.usage,
    },
    update: {
      url: asset.url,
      defaultUrl: asset.defaultUrl,
      mime: asset.mime,
      width: asset.width,
      height: asset.height,
      sizeBytes: asset.sizeBytes,
      alt: asset.alt,
      folder: asset.folder,
      tags: asset.tags,
      isSeeded: asset.isSeeded,
      usage: asset.usage,
    },
    include: { versions: true },
  });

  await prisma.cmsMediaVersion.deleteMany({ where: { assetId: upserted.id } });
  for (const v of asset.versions) {
    await prisma.cmsMediaVersion.create({
      data: {
        assetId: upserted.id,
        url: v.url,
        createdById: v.createdById,
        createdAt: new Date(v.createdAt),
      },
    });
  }
  return true;
}

export async function prismaSaveCollections(input: {
  faqs: FaqItem[];
  helpCategories: HelpCategory[];
  legal: Record<string, LegalDoc>;
}): Promise<boolean> {
  const prisma = await getClient();
  if (!prisma) return false;

  await prisma.cmsFaq.deleteMany({});
  if (input.faqs.length) {
    await prisma.cmsFaq.createMany({
      data: input.faqs.map((f) => ({
        id: f.id,
        category: f.category,
        question: f.question,
        answer: f.answer,
        order: f.order,
        visible: f.visible,
        showOnHome: f.showOnHome,
      })),
    });
  }

  await prisma.cmsHelpCategory.deleteMany({});
  if (input.helpCategories.length) {
    await prisma.cmsHelpCategory.createMany({
      data: input.helpCategories.map((h) => ({
        id: h.id,
        slug: h.slug,
        title: h.title,
        subtitle: h.subtitle,
        iconKey: h.iconKey,
        order: h.order,
      })),
    });
  }

  for (const doc of Object.values(input.legal)) {
    await prisma.cmsLegalDoc.upsert({
      where: { slug: doc.slug },
      create: {
        slug: doc.slug,
        title: doc.title,
        body: { sections: doc.sections },
        version: doc.version,
        effectiveAt: new Date(doc.effectiveAt),
        status: doc.status,
      },
      update: {
        title: doc.title,
        body: { sections: doc.sections },
        version: doc.version,
        effectiveAt: new Date(doc.effectiveAt),
        status: doc.status,
      },
    });
  }
  return true;
}

export async function prismaLoadCollections(): Promise<{
  faqs: FaqItem[];
  helpCategories: HelpCategory[];
  legal: Record<string, LegalDoc>;
} | null> {
  const prisma = await getClient();
  if (!prisma) return null;
  const [faqs, help, legalRows] = await Promise.all([
    prisma.cmsFaq.findMany({ orderBy: { order: "asc" } }),
    prisma.cmsHelpCategory.findMany({ orderBy: { order: "asc" } }),
    prisma.cmsLegalDoc.findMany(),
  ]);
  if (faqs.length === 0 && help.length === 0 && legalRows.length === 0) return null;

  const legal: Record<string, LegalDoc> = {};
  for (const row of legalRows) {
    const body = row.body as { sections?: LegalDoc["sections"] };
    legal[row.slug] = {
      slug: row.slug,
      title: row.title,
      version: row.version,
      effectiveAt: row.effectiveAt.toISOString().slice(0, 10),
      status: row.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
      sections: body?.sections ?? [],
    };
  }

  return {
    faqs: faqs.map((f) => ({
      id: f.id,
      category: f.category,
      question: f.question,
      answer: f.answer,
      order: f.order,
      visible: f.visible,
      showOnHome: f.showOnHome,
    })),
    helpCategories: help.map((h) => ({
      id: h.id,
      slug: h.slug,
      title: h.title,
      subtitle: h.subtitle,
      iconKey: h.iconKey,
      order: h.order,
    })),
    legal,
  };
}
