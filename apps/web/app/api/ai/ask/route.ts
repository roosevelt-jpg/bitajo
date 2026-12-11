import { NextResponse } from "next/server";
import { askAi } from "@/lib/ai/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { question?: string };
  const question = String(body.question ?? "").trim();
  if (!question) {
    return NextResponse.json({ error: "question required" }, { status: 400 });
  }
  if (question.length > 2000) {
    return NextResponse.json({ error: "question too long" }, { status: 400 });
  }
  const result = await askAi(question);
  return NextResponse.json(result);
}
