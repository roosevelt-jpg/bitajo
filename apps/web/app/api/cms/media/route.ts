import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { appendCmsAudit } from "@/lib/cms/cms-audit";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import {
  assertSafeMediaKey,
  getMediaAsset,
  listMediaAssets,
  putMediaAsset,
  replaceMediaAsset,
  updateMediaMeta,
} from "@/lib/cms/media-store";
import {
  prismaExtrasAvailable,
  prismaListMedia,
  prismaSaveMediaAsset,
} from "@/lib/cms/prisma-extras";
import { existsSync } from "node:fs";
import path from "node:path";

export const runtime = "nodejs";

async function maybeHydrateFromPrisma() {
  const file = path.join(process.cwd(), ".data", "cms", "media.json");
  if (existsSync(file)) return;
  const rows = await prismaListMedia();
  for (const asset of rows) putMediaAsset(asset);
}

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;

  await maybeHydrateFromPrisma();
  const url = new URL(req.url);
  const key = url.searchParams.get("key");
  if (key) {
    const asset = getMediaAsset(key);
    if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({
      asset,
      storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
    });
  }
  const items = listMediaAssets({
    q: url.searchParams.get("q") ?? undefined,
    folder: url.searchParams.get("folder") ?? undefined,
    seeded: (url.searchParams.get("seeded") as "seeded" | "uploaded" | "all" | null) ?? "all",
  });
  return NextResponse.json({
    items,
    storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
  });
}

export async function PUT(req: Request) {
  const gate = await requireCmsCapability(req, "manage_media");
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const body = (await req.json()) as { key?: string; alt?: string; tags?: string[] };
  if (!body.key) return NextResponse.json({ error: "key required" }, { status: 400 });
  let key: string;
  try {
    key = assertSafeMediaKey(body.key);
  } catch {
    return NextResponse.json({ error: "Invalid media key" }, { status: 400 });
  }
  const asset = updateMediaMeta(key, { alt: body.alt, tags: body.tags });
  if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prismaSaveMediaAsset(asset);
  try {
    revalidateTag(`media:${key}`);
  } catch {
    /* ignore */
  }
  appendCmsAudit({
    actorRole: actor.role,
    via: actor.via,
    action: "cms.media.meta",
    entityType: "cms_media",
    entityId: key,
  });
  return NextResponse.json({
    asset,
    storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
  });
}

export async function POST(req: Request) {
  const gate = await requireCmsCapability(req, "manage_media");
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const form = await req.formData();
  const rawKey = String(form.get("key") ?? "");
  const alt = form.get("alt") ? String(form.get("alt")) : undefined;
  const file = form.get("file");
  if (!rawKey || !(file instanceof File)) {
    return NextResponse.json({ error: "key and file required" }, { status: 400 });
  }
  let key: string;
  try {
    key = assertSafeMediaKey(rawKey);
  } catch {
    return NextResponse.json({ error: "Invalid media key" }, { status: 400 });
  }
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const asset = replaceMediaAsset({
      key,
      buffer,
      mime: file.type || "application/octet-stream",
      filename: file.name,
      alt,
      actorId: `cms:${actor.role}`,
    });
    await prismaSaveMediaAsset(asset);
    try {
      revalidateTag(`media:${key}`);
      revalidateTag("globals");
    } catch {
      /* ignore */
    }
    appendCmsAudit({
      actorRole: actor.role,
      via: actor.via,
      action: "cms.media.replace",
      entityType: "cms_media",
      entityId: key,
    });
    return NextResponse.json({
      asset,
      storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 400 },
    );
  }
}
