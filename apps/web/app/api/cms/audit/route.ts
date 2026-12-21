import { NextResponse } from "next/server";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import { listCmsAudit } from "@/lib/cms/cms-audit";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;
  return NextResponse.json({ items: listCmsAudit(100) });
}
