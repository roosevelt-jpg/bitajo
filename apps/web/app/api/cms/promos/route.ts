import { NextResponse } from "next/server";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import { appendCmsAudit } from "@/lib/cms/cms-audit";
import { readPromosConfig, writePromosConfig, type PromosConfig } from "@/lib/cms/promos-store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;
  return NextResponse.json({ config: readPromosConfig() });
}

export async function PUT(req: Request) {
  const gate = await requireCmsCapability(req, "edit_draft");
  if ("error" in gate) return gate.error;
  const body = (await req.json()) as Partial<PromosConfig>;
  const config = writePromosConfig(body);
  appendCmsAudit({
    actorRole: gate.actor.role,
    via: gate.actor.via,
    action: "cms.promos.save",
    entityType: "cms_promos",
    entityId: "promos",
  });
  return NextResponse.json({ config });
}
