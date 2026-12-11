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
  const rows =
    Array.isArray(body.rows) && body.rows.length
      ? body.rows.slice(0, 500)
      : sampleRows(from, to);

  const html = buildStatementHtml({
    userLabel: body.userLabel?.trim() || "BITAJO customer",
    from,
    to,
    rows,
  });

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="bitajo-statement-${from}-${to}.html"`,
    },
  });
}

function sampleRows(from: string, to: string): StatementRow[] {
  return [
    {
      at: `${from}T10:00:00Z`,
      type: "deposit",
      asset: "USDT",
      amount: "+250.00",
      memo: "Sample deposit",
    },
    {
      at: `${from}T14:22:00Z`,
      type: "convert",
      asset: "GHS",
      amount: "+3,720.00",
      memo: "USDT → GHS",
    },
    {
      at: `${to}T09:15:00Z`,
      type: "card_topup",
      asset: "USD",
      amount: "-25.00",
      memo: "Virtual card fund",
    },
  ];
}
