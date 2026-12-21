import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { appendCmsAudit } from "@/lib/cms/cms-audit";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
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

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;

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
  const gate = await requireCmsCapability(req, "edit_draft");
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const body = (await req.json()) as {
    faqs?: FaqItem[];
    helpCategories?: HelpCategory[];
    legal?: Record<string, LegalDoc>;
  };
  const current = readCollections();
  let legal = body.legal ?? current.legal;

  const publishingLegal = Object.values(legal).some((d) => d.status === "PUBLISHED");
  if (publishingLegal && !actor.capabilities.includes("edit_legal_publish")) {
    // Content editors may save legal drafts only
    legal = Object.fromEntries(
      Object.entries(legal).map(([slug, doc]) => [
        slug,
        { ...doc, status: "DRAFT" as const },
      ]),
    );
  }

  const next = {
    faqs: body.faqs ?? current.faqs,
    helpCategories: body.helpCategories ?? current.helpCategories,
    legal,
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
  appendCmsAudit({
    actorRole: actor.role,
    via: actor.via,
    action: "cms.collections.save",
    entityType: "cms_collections",
    detail: {
      legalForcedDraft: publishingLegal && !actor.capabilities.includes("edit_legal_publish"),
    },
  });
  return NextResponse.json({
    ...next,
    storage: db ? "prisma+file" : "file",
  });
}
