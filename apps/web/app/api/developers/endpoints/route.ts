import { NextRequest, NextResponse } from "next/server";
import { businessEndpointsJson } from "@/lib/business-api-docs";

function wantsJson(request: NextRequest) {
  const format = request.nextUrl.searchParams.get("format");
  if (format === "json") return true;
  if (format === "html") return false;
  const accept = request.headers.get("accept") ?? "";
  if (accept.includes("text/html")) return false;
  return true;
}

function jsonCatalog() {
  const body = JSON.stringify(businessEndpointsJson(), null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=120",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

/** Browser visits open the designed docs. JSON stays available for integrations. */
export async function GET(request: NextRequest) {
  if (!wantsJson(request)) {
    return NextResponse.redirect(new URL("/developers", request.url), 302);
  }
  return jsonCatalog();
}
