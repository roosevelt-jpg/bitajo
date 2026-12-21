import { NextResponse } from "next/server";
import { businessEndpointsJson } from "@/lib/business-api-docs";

/** Public JSON catalog of all business API endpoints with request/response fields. */
export async function GET() {
  const body = JSON.stringify(businessEndpointsJson(), null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=120",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
