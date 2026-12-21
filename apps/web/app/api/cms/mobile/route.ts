import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { appendCmsAudit } from "@/lib/cms/cms-audit";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import {
  DEFAULT_MOBILE_STATE,
  MOBILE_ROUTES,
  readMobileCms,
  writeMobileCms,
  type MobileCmsState,
} from "@/lib/cms/mobile-store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;
  return NextResponse.json({
    ...readMobileCms(),
    routes: MOBILE_ROUTES,
    defaults: DEFAULT_MOBILE_STATE,
  });
}

export async function PUT(req: Request) {
  const gate = await requireCmsCapability(req, "edit_draft");
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const body = (await req.json()) as Partial<MobileCmsState> & { reset?: boolean };
  if (body.reset) {
    writeMobileCms(structuredClone(DEFAULT_MOBILE_STATE));
  } else {
    const current = readMobileCms();
    const next: MobileCmsState = {
      onboarding: body.onboarding ?? current.onboarding,
      quickActions: (body.quickActions ?? current.quickActions).map((a) => ({
        ...a,
        route: MOBILE_ROUTES.includes(a.route as (typeof MOBILE_ROUTES)[number])
          ? a.route
          : "/more-services",
      })),
      banners: body.banners ?? current.banners,
      config: {
        ...current.config,
        ...(body.config ?? {}),
        featureFlags: {
          ...current.config.featureFlags,
          ...(body.config?.featureFlags ?? {}),
        },
      },
    };
    writeMobileCms(next);
  }

  revalidatePath("/admin/content/mobile");
  appendCmsAudit({
    actorRole: actor.role,
    via: actor.via,
    action: body.reset ? "cms.mobile.reset" : "cms.mobile.save",
    entityType: "cms_mobile",
  });

  return NextResponse.json({
    ...readMobileCms(),
    routes: MOBILE_ROUTES,
  });
}
