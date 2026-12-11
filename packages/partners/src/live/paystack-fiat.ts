import { createHmac, timingSafeEqual } from "node:crypto";
import { NigeriaFiatAdapter } from "../fiat/ng-adapter.js";
import { GhanaFiatAdapter } from "../fiat/gh-adapter.js";
import type {
  CreateVirtualAccountInput,
  InitiatePayoutInput,
  NameEnquiryInput,
  NameEnquiryResult,
  PayoutResult,
  VerifyWebhookInput,
  VirtualAccountResult,
} from "../fiat/types.js";
import { partnerFetchJson, requireEnv } from "./http.js";

type PaystackEnvelope<T> = { status: boolean; message: string; data: T };

function paystackSecret(country: "NG" | "GH"): string {
  if (country === "GH" && process.env.PAYSTACK_GH_SECRET_KEY?.trim()) {
    return process.env.PAYSTACK_GH_SECRET_KEY.trim();
  }
  return requireEnv("PAYSTACK_SECRET_KEY");
}

function paystackBase(): string {
  return (process.env.PAYSTACK_BASE_URL ?? "https://api.paystack.co").replace(/\/$/, "");
}

async function paystackCreateVa(
  provider: string,
  secretKey: string,
  input: CreateVirtualAccountInput,
): Promise<VirtualAccountResult> {
  const preferredBank = process.env.PAYSTACK_VA_BANK ?? "wema-bank";
  const body = await partnerFetchJson<
    PaystackEnvelope<{
      account_number: string;
      bank: { name: string };
      account_name: string;
      id?: number;
    }>
  >(`${paystackBase()}/dedicated_account`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: `${input.userId}@customers.bitajo.local`,
      first_name: input.accountName.split(" ")[0] ?? "Bitajo",
      last_name: input.accountName.split(" ").slice(1).join(" ") || "User",
      phone: process.env.PAYSTACK_CUSTOMER_PHONE_PLACEHOLDER ?? "+2348000000000",
      preferred_bank: preferredBank,
      country: input.countryCode,
    }),
  });
  if (!body.status || !body.data) {
    throw new Error(body.message || "Paystack VA create failed");
  }
  return {
    provider,
    accountNumber: body.data.account_number,
    bankName: body.data.bank?.name ?? preferredBank,
    accountName: body.data.account_name || input.accountName,
    providerRef: String(body.data.id ?? `ps-va-${input.userId}`),
  };
}

async function paystackNameEnquiry(
  secretKey: string,
  input: NameEnquiryInput,
): Promise<NameEnquiryResult> {
  const qs = new URLSearchParams({
    account_number: input.accountNumber,
    bank_code: input.bankCode,
  });
  const body = await partnerFetchJson<
    PaystackEnvelope<{ account_number: string; account_name: string }>
  >(`${paystackBase()}/bank/resolve?${qs}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  return {
    accountName: body.data?.account_name ?? "",
    bankCode: input.bankCode,
    accountNumber: body.data?.account_number ?? input.accountNumber,
    matched: Boolean(body.status && body.data?.account_name),
  };
}

async function paystackPayout(
  provider: string,
  secretKey: string,
  currency: "NGN" | "GHS",
  input: InitiatePayoutInput,
): Promise<PayoutResult> {
  const headers = {
    Authorization: `Bearer ${secretKey}`,
    "Content-Type": "application/json",
  };
  const recipient = await partnerFetchJson<PaystackEnvelope<{ recipient_code: string }>>(
    `${paystackBase()}/transferrecipient`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        type: currency === "NGN" ? "nuban" : "ghipss",
        name: input.accountName,
        account_number: input.accountNumber,
        bank_code: input.bankCode,
        currency,
      }),
    },
  );
  if (!recipient.status || !recipient.data?.recipient_code) {
    return {
      provider,
      providerRef: `ps-fail-${input.idempotencyKey}`,
      status: "failed",
      message: recipient.message || "Recipient create failed",
    };
  }

  const transfer = await partnerFetchJson<
    PaystackEnvelope<{ transfer_code?: string; id?: number }>
  >(`${paystackBase()}/transfer`, {
    method: "POST",
    headers: { ...headers, "Idempotency-Key": input.idempotencyKey },
    body: JSON.stringify({
      source: "balance",
      amount: Number(input.amountMinor),
      recipient: recipient.data.recipient_code,
      reason: input.narration,
      reference: input.idempotencyKey,
      currency,
    }),
  });

  if (!transfer.status) {
    return {
      provider,
      providerRef: `ps-fail-${input.idempotencyKey}`,
      status: "failed",
      message: transfer.message,
    };
  }
  return {
    provider,
    providerRef: String(transfer.data?.transfer_code ?? transfer.data?.id ?? input.idempotencyKey),
    status: "submitted",
  };
}

function verifyPaystackSignature(input: VerifyWebhookInput): boolean {
  const expected = createHmac("sha512", input.secret).update(input.rawBody).digest("hex");
  const provided = input.signatureHeader.trim();
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
  } catch {
    return false;
  }
}

/** Paystack Nigeria — dedicated VA + NUBAN transfers */
export class PaystackNigeriaFiatAdapter extends NigeriaFiatAdapter {
  readonly provider = "paystack-ng";
  private readonly secretKey: string;

  constructor() {
    super();
    this.secretKey = paystackSecret("NG");
  }

  createVirtualAccount(input: CreateVirtualAccountInput) {
    return paystackCreateVa(this.provider, this.secretKey, input);
  }

  nameEnquiry(input: NameEnquiryInput) {
    return paystackNameEnquiry(this.secretKey, input);
  }

  initiatePayout(input: InitiatePayoutInput) {
    return paystackPayout(this.provider, this.secretKey, "NGN", input);
  }

  override verifyWebhookSignature(input: VerifyWebhookInput): boolean {
    return verifyPaystackSignature(input);
  }
}

/** Paystack Ghana — collection + GHS transfers */
export class PaystackGhanaFiatAdapter extends GhanaFiatAdapter {
  readonly provider = "paystack-gh";
  private readonly secretKey: string;

  constructor() {
    super();
    this.secretKey = paystackSecret("GH");
  }

  createVirtualAccount(input: CreateVirtualAccountInput) {
    return paystackCreateVa(this.provider, this.secretKey, input);
  }

  nameEnquiry(input: NameEnquiryInput) {
    return paystackNameEnquiry(this.secretKey, input);
  }

  initiatePayout(input: InitiatePayoutInput) {
    return paystackPayout(this.provider, this.secretKey, "GHS", input);
  }

  override verifyWebhookSignature(input: VerifyWebhookInput): boolean {
    return verifyPaystackSignature(input);
  }
}

/** Paystack event → Bitajo fiat credit fields (NGN kobo / GHS pesewas). */
export function mapPaystackWebhookPayload(payload: Record<string, unknown>): {
  providerEventId: string;
  userId?: string;
  amountMinor?: bigint;
  accountNumber?: string;
  eventType: string;
  creditDeposit: boolean;
} {
  const eventType = String(payload.event ?? payload.type ?? "");
  const data =
    payload.data && typeof payload.data === "object"
      ? (payload.data as Record<string, unknown>)
      : payload;

  const providerEventId = String(
    data.id ??
      data.reference ??
      payload.id ??
      payload.event_id ??
      `ps-${Date.now()}`,
  );

  const meta =
    data.metadata && typeof data.metadata === "object"
      ? (data.metadata as Record<string, unknown>)
      : {};

  const userIdRaw =
    meta.user_id ??
    meta.userId ??
    payload.user_id ??
    payload.userId ??
    data.customer_code;
  const userId =
    userIdRaw != null && String(userIdRaw).length > 0
      ? String(userIdRaw)
      : undefined;

  const dedicated =
    data.dedicated_account && typeof data.dedicated_account === "object"
      ? (data.dedicated_account as Record<string, unknown>)
      : data.authorization && typeof data.authorization === "object"
        ? (data.authorization as Record<string, unknown>)
        : {};
  const accountNumber =
    String(
      dedicated.account_number ??
        data.account_number ??
        meta.account_number ??
        "",
    ) || undefined;

  // Paystack amounts are already in minor units (kobo / pesewas).
  let amountMinor: bigint | undefined;
  if (data.amount != null) {
    amountMinor = BigInt(String(data.amount));
  } else if (payload.amount_minor != null || payload.amountMinor != null) {
    amountMinor = BigInt(String(payload.amount_minor ?? payload.amountMinor));
  }

  const creditDeposit =
    eventType === "charge.success" ||
    eventType === "dedicatedaccount.assign.success" ||
    Boolean(payload.amount_minor || payload.amountMinor);

  return {
    providerEventId,
    userId,
    amountMinor,
    accountNumber,
    eventType: eventType || "paystack.unknown",
    creditDeposit,
  };
}

/** Prefer Paystack secret for HMAC when live; fall back to WEBHOOK_SECRET_*. */
export function resolvePaystackWebhookSecret(fallback: string): string {
  return (
    process.env.PAYSTACK_SECRET_KEY?.trim() ||
    process.env.PAYSTACK_WEBHOOK_SECRET?.trim() ||
    fallback
  );
}
