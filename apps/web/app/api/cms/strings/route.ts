import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { appendCmsAudit } from "@/lib/cms/cms-audit";
import { requireCmsCapability } from "@/lib/cms/cms-auth";
import { getUiStringDefaults, listUiStrings } from "@/lib/cms/ui-strings";
import { readStringOverrides, writeStringOverrides } from "@/lib/cms/strings-store";
import {
  prismaExtrasAvailable,
  prismaGetUiStringOverrides,
  prismaSaveUiStringOverrides,
} from "@/lib/cms/prisma-extras";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const gate = await requireCmsCapability(req, "read");
  if ("error" in gate) return gate.error;

  let overrides = readStringOverrides();
  if (Object.keys(overrides).length === 0) {
    const fromDb = await prismaGetUiStringOverrides();
    if (Object.keys(fromDb).length > 0) {
      writeStringOverrides(fromDb);
      overrides = fromDb;
    }
  }
  return NextResponse.json({
    items: listUiStrings(overrides),
    overrides,
    storage: (await prismaExtrasAvailable()) ? "prisma+file" : "file",
  });
}

export async function PUT(req: Request) {
  const gate = await requireCmsCapability(req, "edit_draft");
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const body = (await req.json()) as {
    overrides?: Record<string, string>;
    resetKey?: string;
    resetAll?: boolean;
  };

  const defaults = getUiStringDefaults();
  let next = { ...readStringOverrides() };

  if (body.resetAll) {
    next = {};
  } else if (body.resetKey) {
    delete next[body.resetKey];
  } else if (body.overrides) {
    for (const [key, value] of Object.entries(body.overrides)) {
      if (!(key in defaults)) continue;
      if (!value || value === defaults[key]) delete next[key];
      else next[key] = value;
    }
  } else {
    return NextResponse.json({ error: "overrides or reset required" }, { status: 400 });
  }

  writeStringOverrides(next);
  const db = await prismaSaveUiStringOverrides(next, defaults);
  revalidatePath("/", "layout");
  revalidatePath("/admin/content/strings");
  appendCmsAudit({
    actorRole: actor.role,
    via: actor.via,
    action: body.resetAll
      ? "cms.strings.reset_all"
      : body.resetKey
        ? "cms.strings.reset_key"
        : "cms.strings.save",
    entityType: "cms_strings",
    entityId: body.resetKey,
  });
  return NextResponse.json({
    items: listUiStrings(next),
    overrides: next,
    storage: db ? "prisma+file" : "file",
  });
}
