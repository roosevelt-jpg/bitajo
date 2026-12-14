import { createHmac, timingSafeEqual } from "node:crypto";
import { UsdRailBaseAdapter } from "../usd/adapter.js";
import type {
  CreateUsdReceiveAccountInput,
  CreditUsdInboundInput,
  CreditUsdInboundResult,
  UsdReceiveAccountResult,
  VerifyUsdWebhookInput,
} from "../usd/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

type IncreaseAccount = { id: string; name?: string };
type IncreaseAccountNumber = {
  id: string;
  account_number?: string;
  routing_number?: string;
  name?: string;
};

/**
 * Named USD receive rail — Increase (ACH/wire account numbers).
 * Docs: https://increase.com/documentation/api
 * Env: INCREASE_API_KEY; optional INCREASE_BASE_URL.
 */
export class IncreaseUsdRailAdapter extends UsdRailBaseAdapter {
  readonly provider = "increase";
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor() {
    super();
    this.apiKey = requireEnv("INCREASE_API_KEY");
    this.baseUrl = (
      process.env.INCREASE_BASE_URL?.trim() || "https://api.increase.com"
    ).replace(/\/$/, "");
  }

  private headers(idempotencyKey?: string): Record<string, string> {
    const h: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (idempotencyKey) h["Idempotency-Key"] = idempotencyKey;
    return h;
  }

  async createReceiveAccount(
    input: CreateUsdReceiveAccountInput,
  ): Promise<UsdReceiveAccountResult> {
    const account = await partnerFetchJson<IncreaseAccount>(`${this.baseUrl}/accounts`, {
      method: "POST",
      headers: this.headers(`acct-${input.userId}`),
      body: JSON.stringify({
        name: input.accountName,
        entity_id: process.env.INCREASE_ENTITY_ID?.trim() || undefined,
      }),
    });
    const number = await partnerFetchJson<IncreaseAccountNumber>(
      `${this.baseUrl}/account_numbers`,
      {
        method: "POST",
        headers: this.headers(`num-${input.userId}`),
        body: JSON.stringify({
          account_id: account.id,
          name: input.accountName,
        }),
      },
    );
    return {
      provider: this.provider,
      providerRef: number.id || account.id,
      accountNumber: String(number.account_number ?? ""),
      routingNumber: String(number.routing_number ?? ""),
      bankName: process.env.INCREASE_BANK_NAME?.trim() || "Increase",
      accountName: number.name || input.accountName,
      currency: "USD",
    };
  }

  async simulateInbound(
    input: CreditUsdInboundInput,
  ): Promise<CreditUsdInboundResult> {
    // Increase sandbox inbound simulation (fails closed if the sandbox path is missing).
    const body = await partnerFetchJson<{ id?: string; status?: string }>(
      `${this.baseUrl}/simulations/inbound_ach_transfers`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({
          account_number_id: input.providerRef,
          amount: Number(input.amountMinor),
        }),
      },
    );
    return {
      provider: this.provider,
      providerEventId: String(body.id ?? `inc-in-${input.providerRef}`),
      status: body.status === "returned" ? "rejected" : "received",
      amountMinor: input.amountMinor,
    };
  }

  override verifyWebhookSignature(input: VerifyUsdWebhookInput): boolean {
    if (!input.secret) return false;
    const header = input.signatureHeader.trim();
    // Increase: "t=<unix>,v1=<hex>" or raw sha256 hex
    const v1 = header.match(/v1=([0-9a-f]+)/i)?.[1];
    const provided = (v1 ?? header.replace(/^sha256=/i, "")).trim();
    const expected = createHmac("sha256", input.secret)
      .update(input.rawBody)
      .digest("hex");
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
    } catch {
      return false;
    }
  }
}

export function mapUsdWebhookPayload(payload: Record<string, unknown>): {
  providerEventId: string;
  userId?: string;
  accountNumber?: string;
  amountMinor?: bigint;
  creditDeposit: boolean;
  eventType: string;
} {
  const eventType = String(
    payload.type ?? payload.event ?? payload.event_type ?? "usd.inbound",
  );
  const data =
    payload.data && typeof payload.data === "object"
      ? (payload.data as Record<string, unknown>)
      : payload;
  const providerEventId = String(
    payload.id ?? data.id ?? data.provider_ref ?? data.providerRef ?? "",
  );
  const meta =
    data.metadata && typeof data.metadata === "object"
      ? (data.metadata as Record<string, unknown>)
      : {};
  const userId = String(
    meta.user_id ?? meta.userId ?? data.user_id ?? data.userId ?? payload.userId ?? "",
  ) || undefined;
  const accountNumber = String(
    data.account_number ??
      data.accountNumber ??
      (data.account_number_id as string | undefined) ??
      "",
  ) || undefined;

  let amountMinor: bigint | undefined;
  if (data.amount_minor != null || data.amountMinor != null || payload.amount_minor != null) {
    amountMinor = BigInt(String(data.amount_minor ?? data.amountMinor ?? payload.amount_minor));
  } else if (typeof data.amount === "number") {
    // Increase amounts are integer cents
    amountMinor = BigInt(Math.trunc(data.amount));
  } else if (typeof data.amount === "string" && /^\d+$/.test(data.amount)) {
    amountMinor = BigInt(data.amount);
  }

  const creditTypes = [
    "inbound",
    "credit",
    "transaction.created",
    "inbound_ach_transfer",
    "inbound_wire_transfer",
    "usd.inbound",
    "charge.success",
  ];
  const creditDeposit = creditTypes.some((t) => eventType.toLowerCase().includes(t));

  return {
    providerEventId: providerEventId || `usd-${Date.now()}`,
    userId,
    accountNumber,
    amountMinor,
    creditDeposit,
    eventType,
  };
}
