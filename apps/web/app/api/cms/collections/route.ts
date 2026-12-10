import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  readCollections,
  writeCollections,
  type FaqItem,
  type HelpCategory,
  type LegalDoc,
} from "@/lib/cms/collections-store";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(readCollections());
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
  return NextResponse.json(next);
}
