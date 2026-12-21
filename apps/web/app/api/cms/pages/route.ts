import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { appendCmsAudit } from "@/lib/cms/cms-audit";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import { listAllCmsPagesLive, loadGlobalsLive } from "@/lib/cms/load";
import { placePageInMenu, type MenuPlace } from "@/lib/cms/menu-place";
import { prismaSaveGlobals } from "@/lib/cms/prisma-extras";
import { repoGetPage, repoListPages, repoSavePage, storageMode } from "@/lib/cms/repository";
import { saveStoredGlobals } from "@/lib/cms/file-store";
import type { CmsPage } from "@/lib/cms/types";

export const runtime = "nodejs";

const RESERVED = new Set([
  "home",
  "api",
  "admin",
  "app",
  "login",
  "signup",
  "preview",
  "onboarding",
  "auth",
  "ops",
  "developers",
]);

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;

  return NextResponse.json({
    pages: await listAllCmsPagesLive(),
    storage: await storageMode(),
  });
}

export async function POST(req: Request) {
  const gate = await requireCmsCapability(req, "publish");
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const body = (await req.json()) as {
    title?: string;
    slug?: string;
    menu?: MenuPlace;
  };
  const title = body.title?.trim() ?? "";
  const slug = (body.slug ?? title)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || RESERVED.has(slug)) {
    return NextResponse.json({ error: "Choose a different page address" }, { status: 400 });
  }
  if ((await repoGetPage(slug)) || (await repoListPages()).some((page) => page.slug === slug)) {
    return NextResponse.json({ error: "That page address already exists" }, { status: 409 });
  }
  const existing = await listAllCmsPagesLive();
  if (existing.some((page) => page.slug === slug)) {
    return NextResponse.json({ error: "That page address already exists" }, { status: 409 });
  }

  const page: CmsPage = {
    slug,
    title,
    template: "MARKETING",
    status: "PUBLISHED",
    seo: {
      title: `${title} · Sawa`,
      description: title,
    },
    sections: [
      {
        key: `${slug}.header`,
        type: "pageHeader",
        order: 0,
        visible: true,
        data: {
          background: "surface",
          heading: title,
          body: "Add the page content in the editor.",
        },
      },
    ],
  };

  const saved = await repoSavePage(page, { note: "Created page", actorId: `cms:${actor.role}` });

  const menu = body.menu ?? { place: "none" as const };
  if (menu.place === "header" || menu.place === "footer") {
    const globals = placePageInMenu(await loadGlobalsLive(), { label: title, href: `/${slug}` }, menu);
    saveStoredGlobals(globals);
    await prismaSaveGlobals(globals);
  }

  revalidatePath("/");
  revalidatePath(`/${slug}`);
  revalidatePath("/admin/content");
  revalidatePath("/admin/content/globals");

  appendCmsAudit({
    actorRole: actor.role,
    via: actor.via,
    action: "cms.page.create",
    entityType: "cms_page",
    entityId: slug,
    detail: { menu },
  });

  return NextResponse.json({ page: saved.page, storage: saved.storage });
}
