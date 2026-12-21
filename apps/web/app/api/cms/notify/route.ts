import { NextResponse } from "next/server";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import { appendCmsAudit } from "@/lib/cms/cms-audit";
import {
  enqueueActivityEmail,
  listNotifyOutbox,
  readNotifyConfig,
  writeNotifyConfig,
  type NotifyConfig,
} from "@/lib/cms/notify-store";
import type { ActivityEmailKind } from "@/lib/cms/email-brand";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;
  return NextResponse.json({
    config: readNotifyConfig(),
    outbox: listNotifyOutbox(40),
  });
}

export async function PUT(req: Request) {
  const gate = await requireCmsCapability(req, "edit_draft");
  if ("error" in gate) return gate.error;
  const body = (await req.json()) as Partial<NotifyConfig> & {
    preview?: { to?: string; kind?: ActivityEmailKind };
  };

  if (body.preview) {
    const item = enqueueActivityEmail({
      to: body.preview.to || "preview@sawamoney.com",
      kind: body.preview.kind || "new_device",
      status: "preview",
      detail: {
        when: new Date().toLocaleString(),
        ip: "102.89.23.10",
        device: "Chrome on macOS",
        code: "482913",
        summary: "Preview of a branded Sawa activity email.",
      },
      origin: new URL(req.url).origin,
    });
    appendCmsAudit({
      actorRole: gate.actor.role,
      via: gate.actor.via,
      action: "cms.notify.preview",
      entityType: "cms_notify",
      entityId: item.id,
    });
    return NextResponse.json({
      config: readNotifyConfig(),
      outbox: listNotifyOutbox(40),
      preview: item,
    });
  }

  const config = writeNotifyConfig(body);
  appendCmsAudit({
    actorRole: gate.actor.role,
    via: gate.actor.via,
    action: "cms.notify.save",
    entityType: "cms_notify",
    entityId: "notify",
  });
  return NextResponse.json({ config, outbox: listNotifyOutbox(40) });
}
