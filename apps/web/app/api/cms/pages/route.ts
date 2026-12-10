import { NextResponse } from "next/server";
import { listAllCmsPages } from "@/lib/cms/load";
import { cmsStorageMode } from "@/lib/cms/prisma-bridge";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    pages: listAllCmsPages(),
    storage: cmsStorageMode(),
  });
}
