import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { loadPageForEdit, loadPageRaw } from "@/lib/cms/load";
import {
  repoGetPage,
  repoListRevisions,
  repoRestore,
  repoSavePage,
  storageMode,
} from "@/lib/cms/repository";
import type { CmsPage } from "@/lib/cms/types";

export const runtime = "nodejs";

type Body = {
  action?: "save" | "publish" | "schedule" | "draft" | "restore";
  page?: CmsPage;
  publishAt?: string;
  note?: string;
  revisionId?: string;
};

function revalidateMarketing(slug: string) {
  try {
    revalidateTag(`page:${slug}`);
    revalidateTag("globals");
  } catch {
    /* tag API may be unavailable in some runtimes */
  }
  revalidatePath(slug === "home" ? "/" : `/${slug}`);
  revalidatePath("/admin/content");
  revalidatePath(`/admin/content/${slug}`);
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;
  const fromRepo = await repoGetPage(slug);
  const page = fromRepo ?? loadPageForEdit(slug);
  if (!page) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    page,
    revisions: await repoListRevisions(slug),
    storage: await storageMode(),
  });
}

export async function PUT(
  req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;
  const body = (await req.json()) as Body;
  const action = body.action ?? "save";

  if (action === "restore") {
    if (!body.revisionId) {
      return NextResponse.json({ error: "revisionId required" }, { status: 400 });
    }
    const restored = await repoRestore(slug, body.revisionId);
    if (!restored) return NextResponse.json({ error: "Revision not found" }, { status: 404 });
    if (restored.page.status === "PUBLISHED") revalidateMarketing(slug);
    return NextResponse.json({
      page: restored.page,
      revisions: await repoListRevisions(slug),
      storage: restored.storage,
    });
  }

  const existing = (await repoGetPage(slug)) ?? loadPageRaw(slug);
  if (!existing && !body.page) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let page: CmsPage = body.page ? { ...body.page, slug } : existing!;

  if (action === "publish") {
    page = { ...page, status: "PUBLISHED" };
  } else if (action === "draft") {
    page = { ...page, status: "DRAFT" };
  } else if (action === "schedule") {
    if (!body.publishAt) {
      return NextResponse.json({ error: "publishAt required" }, { status: 400 });
    }
    page = { ...page, status: "SCHEDULED", publishAt: body.publishAt };
  }

  page = {
    ...page,
    sections: page.sections.map((s, order) => ({ ...s, order })),
  };

  const note =
    body.note ??
    (action === "publish"
      ? "Published"
      : action === "schedule"
        ? `Scheduled ${body.publishAt}`
        : action === "draft"
          ? "Saved draft"
          : "Saved");

  const saved = await repoSavePage(page, { note });
  if (saved.page.status === "PUBLISHED") revalidateMarketing(slug);

  return NextResponse.json({
    page: saved.page,
    revision: saved.revision,
    revisions: await repoListRevisions(slug),
    publishAt: body.publishAt ?? null,
    storage: saved.storage,
  });
}
