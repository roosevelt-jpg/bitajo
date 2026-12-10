import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { listStoredPages, saveStoredPage } from "@/lib/cms/file-store";

export const runtime = "nodejs";

/**
 * Publish SCHEDULED pages whose publishAt has passed.
 * Call from a minute cron (Vercel cron / worker). Optional CRON_SECRET header.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization") ?? "";
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const now = Date.now();
  const published: string[] = [];

  for (const page of listStoredPages()) {
    if (page.status !== "SCHEDULED") continue;
    const at = (page as CmsPageWithSchedule).publishAt;
    if (!at || new Date(at).getTime() > now) continue;
    const next = { ...page, status: "PUBLISHED" as const };
    saveStoredPage(next, { note: `Cron published (${at})`, actorId: "cron" });
    published.push(page.slug);
    try {
      revalidateTag(`page:${page.slug}`);
    } catch {
      /* ignore */
    }
    revalidatePath(page.slug === "home" ? "/" : `/${page.slug}`);
  }

  return NextResponse.json({ published, count: published.length });
}

type CmsPageWithSchedule = { publishAt?: string };
