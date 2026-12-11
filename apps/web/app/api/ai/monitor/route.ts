import { NextResponse } from "next/server";
import { monitorActivity, type FraudSignal } from "@/lib/ai/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { signals?: FraudSignal[] };
  const signals = Array.isArray(body.signals) ? body.signals.slice(0, 20) : [];
  return NextResponse.json(monitorActivity(signals));
}
