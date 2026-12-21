import { NextResponse } from "next/server";
import {
  cmsRoleLabel,
  opsAuthConfigured,
  resolveCmsActor,
} from "@/lib/cms/cms-auth";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const actor = await resolveCmsActor(req);
  if (!actor) {
    return NextResponse.json(
      { error: "Sign in with a staff account, or send a CMS staff key", authConfigured: opsAuthConfigured() },
      { status: 401 },
    );
  }
  return NextResponse.json({
    role: actor.role,
    label: cmsRoleLabel(actor.role),
    via: actor.via,
    capabilities: actor.capabilities,
    authConfigured: opsAuthConfigured(),
  });
}
