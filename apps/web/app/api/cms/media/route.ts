import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import {
  getMediaAsset,
  listMediaAssets,
  replaceMediaAsset,
  updateMediaMeta,
} from "@/lib/cms/media-store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const key = url.searchParams.get("key");
  if (key) {
    const asset = getMediaAsset(key);
    if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ asset });
  }
  const items = listMediaAssets({
    q: url.searchParams.get("q") ?? undefined,
    folder: url.searchParams.get("folder") ?? undefined,
    seeded: (url.searchParams.get("seeded") as "seeded" | "uploaded" | "all" | null) ?? "all",
  });
  return NextResponse.json({ items });
}

export async function PUT(req: Request) {
  const body = (await req.json()) as { key?: string; alt?: string; tags?: string[] };
  if (!body.key) return NextResponse.json({ error: "key required" }, { status: 400 });
  const asset = updateMediaMeta(body.key, { alt: body.alt, tags: body.tags });
  if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    revalidateTag(`media:${body.key}`);
  } catch {
    /* ignore */
  }
  return NextResponse.json({ asset });
}

export async function POST(req: Request) {
  const form = await req.formData();
  const key = String(form.get("key") ?? "");
  const alt = form.get("alt") ? String(form.get("alt")) : undefined;
  const file = form.get("file");
  if (!key || !(file instanceof File)) {
    return NextResponse.json({ error: "key and file required" }, { status: 400 });
  }
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const asset = replaceMediaAsset({
      key,
      buffer,
      mime: file.type || "application/octet-stream",
      filename: file.name,
      alt,
      actorId: "cms-editor",
    });
    try {
      revalidateTag(`media:${key}`);
      revalidateTag("globals");
    } catch {
      /* ignore */
    }
    return NextResponse.json({ asset });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 400 },
    );
  }
}
