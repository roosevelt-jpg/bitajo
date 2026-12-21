import { NextResponse } from "next/server";
import { aiLiveAvailable, readAiConfig, writeAiConfig, type AiMode } from "@/lib/cms/ai-store";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import { appendCmsAudit } from "@/lib/cms/cms-audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;
  return NextResponse.json({
    config: readAiConfig(),
    liveAvailable: aiLiveAvailable(),
  });
}

export async function PUT(req: Request) {
  const gate = await requireCmsCapability(req, "edit_draft");
  if ("error" in gate) return gate.error;
  const { actor } = gate;
  const body = (await req.json().catch(() => ({}))) as Partial<{
    mode: AiMode;
    monitorEnabled: boolean;
    suggestRates: boolean;
    suggestGiftCards: boolean;
  }>;
  const mode =
    body.mode === "live" || body.mode === "off" || body.mode === "mock" ? body.mode : undefined;
  if (mode === "live" && !aiLiveAvailable()) {
    return NextResponse.json(
      {
        error: "OPENAI_API_KEY is not set — keep mode=mock or add the key under App Secrets",
        config: readAiConfig(),
        liveAvailable: false,
      },
      { status: 400 },
    );
  }
  const config = writeAiConfig({
    ...(mode ? { mode } : {}),
    ...(typeof body.monitorEnabled === "boolean" ? { monitorEnabled: body.monitorEnabled } : {}),
    ...(typeof body.suggestRates === "boolean" ? { suggestRates: body.suggestRates } : {}),
    ...(typeof body.suggestGiftCards === "boolean"
      ? { suggestGiftCards: body.suggestGiftCards }
      : {}),
  });
  appendCmsAudit({
    actorRole: actor.role,
    via: actor.via,
    action: "cms.ai.save",
    entityType: "cms_ai",
    entityId: "ai",
  });
  return NextResponse.json({ config, liveAvailable: aiLiveAvailable() });
}
