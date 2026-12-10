import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import {
  getMediaAsset,
  resetMediaAsset,
  restoreMediaVersion,
} from "@/lib/cms/media-store";
import { prismaExtrasAvailable, prismaSaveMediaAsset } from "@/lib/cms/prisma-extras";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ key: string }> },
) {
  const { key } = await ctx.params;
  const asset = getMediaAsset(decodeURIComponent(key));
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
  const { key: raw } = await ctx.params;
  const key = decodeURIComponent(raw);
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
