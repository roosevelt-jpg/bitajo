import { NextResponse } from "next/server";
import { buildStatementHtml, type StatementRow } from "@/lib/ai/engine";
import { readAiConfig } from "@/lib/cms/ai-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const cfg = readAiConfig();
  if (cfg.mode === "off") {
    return NextResponse.json({ error: "Ask AI is off" }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    userLabel?: string;
    from?: string;
    to?: string;
    rows?: StatementRow[];
  };

  const from = body.from ?? new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const to = body.to ?? new Date().toISOString().slice(0, 10);
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 500) : [];
  if (!rows.length) {
    return NextResponse.json({ error: "No account activity to put on a statement" }, { status: 400 });
  }

  const html = buildStatementHtml({
    userLabel: body.userLabel?.trim() || "Sawa customer",
    from,
    to,
    rows,
  });

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="sawa-statement-${from}-${to}.html"`,
    },
  });
}

