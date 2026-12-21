import { NextResponse } from "next/server";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import { listAllCmsPages } from "@/lib/cms/load";
import { repoListPages, storageMode } from "@/lib/cms/repository";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;

  const fromRepo = await repoListPages();
  const pages =
    fromRepo.length > 0
      ? fromRepo.map((p) => ({ slug: p.slug, title: p.title, status: p.status }))
      : listAllCmsPages();
  return NextResponse.json({
    pages,
    storage: await storageMode(),
  });
}
