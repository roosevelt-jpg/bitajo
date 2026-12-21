import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { appendCmsAudit } from "@/lib/cms/cms-audit";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import { loadGlobals } from "@/lib/cms/load";
import { getStoredGlobals, saveStoredGlobals } from "@/lib/cms/file-store";
import { prismaExtrasAvailable, prismaGetGlobals, prismaSaveGlobals } from "@/lib/cms/prisma-extras";
import type { CmsGlobals } from "@/lib/cms/types";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;

  const fromDb = await prismaGetGlobals();
  if (fromDb && !getStoredGlobals()) {
    saveStoredGlobals(fromDb);
  }
  return NextResponse.json({
    globals: loadGlobals(),
    persisted: Boolean(getStoredGlobals() || fromDb),
    storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
  });
}

export async function PUT(req: Request) {
  const gate = await requireCmsCapability(req, "edit_draft");
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const body = (await req.json()) as { globals?: CmsGlobals };
  if (!body.globals) {
    return NextResponse.json({ error: "globals required" }, { status: 400 });
  }
  const saved = saveStoredGlobals(body.globals);
  const db = await prismaSaveGlobals(body.globals);
  try {
    revalidateTag("globals");
  } catch {
    /* ignore */
  }
  revalidatePath("/");
  revalidatePath("/admin/content/globals");
  for (const slug of [
    "personal",
    "business",
    "rates",
    "card",
    "pricing",
    "about",
    "help",
    "contact",
  ]) {
    revalidatePath(`/${slug}`);
  }
  appendCmsAudit({
    actorRole: actor.role,
    via: actor.via,
    action: "cms.globals.save",
    entityType: "cms_globals",
  });
  return NextResponse.json({
    globals: saved,
    persisted: true,
    storage: db ? "prisma+file" : "file",
  });
}
