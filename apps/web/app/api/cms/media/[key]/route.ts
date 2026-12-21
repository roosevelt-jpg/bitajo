import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { appendCmsAudit } from "@/lib/cms/cms-audit";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import {
  assertSafeMediaKey,
  getMediaAsset,
  resetMediaAsset,
  restoreMediaVersion,
} from "@/lib/cms/media-store";
import { prismaExtrasAvailable, prismaSaveMediaAsset } from "@/lib/cms/prisma-extras";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ key: string }> },
) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;

  const { key: raw } = await ctx.params;
  let key: string;
  try {
    key = assertSafeMediaKey(decodeURIComponent(raw));
  } catch {
    return NextResponse.json({ error: "Invalid media key" }, { status: 400 });
  }
  const asset = getMediaAsset(key);
  if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    asset,
    storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
  });
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ key: string }> },
) {
  const gate = await requireCmsCapability(req, "manage_media");
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const { key: raw } = await ctx.params;
  let key: string;
  try {
    key = assertSafeMediaKey(decodeURIComponent(raw));
  } catch {
    return NextResponse.json({ error: "Invalid media key" }, { status: 400 });
  }
  const body = (await req.json()) as { action?: "reset" | "restore"; versionId?: string };
  try {
    if (body.action === "reset") {
      const asset = resetMediaAsset(key);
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
        action: "cms.media.reset",
        entityType: "cms_media",
        entityId: key,
      });
      return NextResponse.json({
        asset,
        storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
      });
    }
    if (body.action === "restore") {
      if (!body.versionId) {
        return NextResponse.json({ error: "versionId required" }, { status: 400 });
      }
      const asset = restoreMediaVersion(key, body.versionId);
      if (!asset) return NextResponse.json({ error: "Version not found" }, { status: 404 });
      await prismaSaveMediaAsset(asset);
      try {
        revalidateTag(`media:${key}`);
      } catch {
        /* ignore */
      }
      appendCmsAudit({
        actorRole: actor.role,
        via: actor.via,
        action: "cms.media.restore",
        entityType: "cms_media",
        entityId: key,
        detail: { versionId: body.versionId },
      });
      return NextResponse.json({
        asset,
        storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
      });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 400 },
    );
  }
}
