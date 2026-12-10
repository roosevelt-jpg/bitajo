import type { CmsPage } from "./types";
import type { CmsRevision } from "./file-store";

type PrismaLike = {
  cmsPage: {
    findUnique: (args: unknown) => Promise<DbPage | null>;
    findMany: (args?: unknown) => Promise<DbPage[]>;
    upsert: (args: unknown) => Promise<DbPage>;
  };
  cmsSection: {
    deleteMany: (args: unknown) => Promise<unknown>;
    createMany: (args: unknown) => Promise<unknown>;
  };
  cmsPageRevision: {
    findMany: (args: unknown) => Promise<DbRevision[]>;
    create: (args: unknown) => Promise<DbRevision>;
  };
  $disconnect: () => Promise<void>;
};

type DbPage = {
  id: string;
  slug: string;
  title: string;
  template: string;
  status: string;
  publishAt: Date | null;
  seo: unknown;
  sections: Array<{
    key: string;
    type: string;
    order: number;
    visible: boolean;
    data: unknown;
    defaultData: unknown;
  }>;
};

type DbRevision = {
  id: string;
  snapshot: unknown;
  note: string | null;
  createdById: string;
  createdAt: Date;
};

let client: PrismaLike | null | undefined;

async function getClient(): Promise<PrismaLike | null> {
  if (!process.env.DATABASE_URL) return null;
  if (client !== undefined) return client;
  try {
    const mod = await import("@bitajo/db");
    client = new mod.PrismaClient() as unknown as PrismaLike;
    return client;
  } catch {
    client = null;
    return null;
  }
}

function fromDb(page: DbPage): CmsPage {
  return {
    slug: page.slug,
    title: page.title,
    template: page.template as CmsPage["template"],
    status: page.status as CmsPage["status"],
    publishAt: page.publishAt ? page.publishAt.toISOString() : undefined,
    seo: page.seo as CmsPage["seo"],
    sections: page.sections
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((s) => ({
        key: s.key,
        type: s.type,
        order: s.order,
        visible: s.visible,
        data: (s.data ?? {}) as Record<string, unknown>,
      })),
  };
}

export async function prismaGetPage(slug: string): Promise<CmsPage | null> {
  const prisma = await getClient();
  if (!prisma) return null;
  const page = await prisma.cmsPage.findUnique({
    where: { slug },
    include: { sections: true },
  });
  return page ? fromDb(page) : null;
}

export async function prismaListPages(): Promise<CmsPage[]> {
  const prisma = await getClient();
  if (!prisma) return [];
  const pages = await prisma.cmsPage.findMany({
    include: { sections: true },
    orderBy: { slug: "asc" },
  });
  return pages.map(fromDb);
}

export async function prismaSavePage(
  page: CmsPage,
  opts?: { note?: string; actorId?: string },
): Promise<{ page: CmsPage; revision: CmsRevision } | null> {
  const prisma = await getClient();
  if (!prisma) return null;

  const upserted = await prisma.cmsPage.upsert({
    where: { slug: page.slug },
    create: {
      slug: page.slug,
      title: page.title,
      template: page.template,
      status: page.status,
      publishAt: page.publishAt ? new Date(page.publishAt) : null,
      seo: page.seo,
      sections: {
        create: page.sections.map((s) => ({
          key: s.key,
          type: s.type,
          order: s.order,
          visible: s.visible,
          data: s.data,
          defaultData: s.data,
        })),
      },
    },
    update: {
      title: page.title,
      template: page.template,
      status: page.status,
      publishAt: page.publishAt ? new Date(page.publishAt) : null,
      seo: page.seo,
    },
    include: { sections: true },
  });

  await prisma.cmsSection.deleteMany({ where: { pageId: upserted.id } });
  await prisma.cmsSection.createMany({
    data: page.sections.map((s) => ({
      pageId: upserted.id,
      key: s.key,
      type: s.type,
      order: s.order,
      visible: s.visible,
      data: s.data,
      defaultData: s.data,
    })),
  });

  const rev = await prisma.cmsPageRevision.create({
    data: {
      pageId: upserted.id,
      snapshot: page,
      note: opts?.note ?? "Saved",
      createdById: opts?.actorId ?? "cms-editor",
    },
  });

  const fresh = await prisma.cmsPage.findUnique({
    where: { id: upserted.id },
    include: { sections: true },
  });

  return {
    page: fromDb(fresh!),
    revision: {
      id: rev.id,
      note: rev.note ?? "Saved",
      createdAt: rev.createdAt.toISOString(),
      createdById: rev.createdById,
      snapshot: page,
    },
  };
}

export async function prismaListRevisions(slug: string): Promise<CmsRevision[]> {
  const prisma = await getClient();
  if (!prisma) return [];
  const page = await prisma.cmsPage.findUnique({ where: { slug } });
  if (!page) return [];
  const rows = await prisma.cmsPageRevision.findMany({
    where: { pageId: page.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return rows.map((r) => ({
    id: r.id,
    note: r.note ?? "Revision",
    createdAt: r.createdAt.toISOString(),
    createdById: r.createdById,
    snapshot: r.snapshot as CmsPage,
  }));
}

export async function prismaAvailable(): Promise<boolean> {
  return Boolean(await getClient());
}
