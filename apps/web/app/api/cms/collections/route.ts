import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  readCollections,
  writeCollections,
  type FaqItem,
  type HelpCategory,
  type LegalDoc,
} from "@/lib/cms/collections-store";
import {
  prismaExtrasAvailable,
  prismaLoadCollections,
  prismaSaveCollections,
} from "@/lib/cms/prisma-extras";
import { existsSync } from "node:fs";
import path from "node:path";

export const runtime = "nodejs";

function collectionsFileExists() {
  return existsSync(path.join(process.cwd(), ".data", "cms", "collections.json"));
}

export async function GET() {
  if (!collectionsFileExists()) {
    const fromDb = await prismaLoadCollections();
    if (fromDb) writeCollections(fromDb);
  }
  return NextResponse.json({
    ...readCollections(),
    storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
  });
}

export async function PUT(req: Request) {
  const body = (await req.json()) as {
    faqs?: FaqItem[];
    helpCategories?: HelpCategory[];
    legal?: Record<string, LegalDoc>;
  };
  const current = readCollections();
  const next = {
    faqs: body.faqs ?? current.faqs,
    helpCategories: body.helpCategories ?? current.helpCategories,
    legal: body.legal ?? current.legal,
  };
  writeCollections(next);
  const db = await prismaSaveCollections(next);
  try {
    revalidateTag("globals");
  } catch {
    /* ignore */
  }
  revalidatePath("/");
  revalidatePath("/help");
  revalidatePath("/legal", "layout");
  for (const slug of Object.keys(next.legal)) {
    revalidatePath(`/legal/${slug}`);
  }
  revalidatePath("/admin/content/collections");
  return NextResponse.json({
    ...next,
    storage: db ? "prisma+file" : "file",
  });
}
