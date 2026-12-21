import { NextResponse } from "next/server";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import { readPricingConfig, writePricingConfig, type PricingConfig } from "@/lib/cms/pricing-store";
import { appendCmsAudit } from "@/lib/cms/cms-audit";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;
  return NextResponse.json({ config: readPricingConfig() });
}

export async function PUT(req: Request) {
  const gate = await requireCmsCapability(req, "edit_draft");
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const body = (await req.json()) as Partial<PricingConfig>;
  const config = writePricingConfig(body);
  appendCmsAudit({
    actorRole: actor.role,
    via: actor.via,
    action: "cms.pricing.save",
    entityType: "cms_pricing",
    entityId: "pricing",
  });
  return NextResponse.json({ config });
}
