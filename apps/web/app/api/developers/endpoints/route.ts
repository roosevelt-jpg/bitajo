import { NextResponse } from "next/server";
import { businessEndpointsJson } from "@/lib/business-api-docs";

/** Public JSON catalog of all business API endpoints with request/response fields. */
export async function GET() {
  return NextResponse.json(businessEndpointsJson(), {
    headers: {
      "Cache-Control": "public, max-age=120",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
