import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getUiStringDefaults, listUiStrings } from "@/lib/cms/ui-strings";
import { readStringOverrides, writeStringOverrides } from "@/lib/cms/strings-store";

export const runtime = "nodejs";

export async function GET() {
  const overrides = readStringOverrides();
  return NextResponse.json({
    items: listUiStrings(overrides),
    overrides,
  });
}

export async function PUT(req: Request) {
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
  revalidatePath("/", "layout");
  revalidatePath("/admin/content/strings");
  return NextResponse.json({
    items: listUiStrings(next),
    overrides: next,
  });
}
