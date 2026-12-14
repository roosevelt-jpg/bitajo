import { NextResponse } from "next/server";
import { createHelpTicket } from "@/lib/help-tickets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    email?: string;
    category?: string;
    subject?: string;
    body?: string;
  };
  try {
    const ticket = createHelpTicket({
      name: String(body.name ?? ""),
      email: String(body.email ?? ""),
      category: String(body.category ?? ""),
      subject: String(body.subject ?? ""),
      body: String(body.body ?? ""),
    });
    return NextResponse.json({ ticket: { id: ticket.id, status: ticket.status, createdAt: ticket.createdAt } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not submit ticket" },
      { status: 400 },
    );
  }
}
