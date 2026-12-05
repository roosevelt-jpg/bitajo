const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown,
  ) {
    super(message);
  }
}

function messageFromBody(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const b = body as { message?: string | string[] };
  if (Array.isArray(b.message)) return b.message.join(", ");
  if (typeof b.message === "string") return b.message;
  return fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/v1${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      "Cannot reach Bitajo API. Is it running on port 3001?",
      0,
    );
  }
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(messageFromBody(body, res.statusText), res.status, body);
  }
  return body as T;
}

export const api = {
  getBalances: (userId: string) =>
    request<{
      countryCode: string;
      homeFiat: string;
      balances: Array<{
        assetCode: string;
        availableMinor: string;
        available: number;
        isHomeFiat: boolean;
      }>;
    }>(`/wallets/${userId}`),

  ensureVirtualAccount: (userId: string) =>
    request<{
      accountNumber: string;
      bankName: string | null;
      accountName: string | null;
      assetCode: string;
      provider: string;
    }>(`/wallets/${userId}/virtual-account`, { method: "POST" }),

  cryptoAddress: (input: {
    userId: string;
    assetCode: "BTC" | "USDT" | "USDC";
    network?: string;
  }) =>
    request<{
      address: string;
      network: string;
      assetCode: string;
      memo?: string | null;
    }>("/payments/crypto-address", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  nameEnquiry: (input: {
    userId: string;
    bankCode: string;
    accountNumber: string;
  }) =>
    request<{ accountName: string; matched: boolean }>("/payments/name-enquiry", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  payout: (input: {
    userId: string;
    amountMinor: string;
    bankCode: string;
    accountNumber: string;
    idempotencyKey: string;
  }) =>
    request<{
      payout: { id: string; status: string; amountMinor: string; assetCode: string };
      duplicate: boolean;
    }>("/payments/payout", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  simulateDeposit: (input: {
    userId: string;
    amountMinor: string;
    providerRef: string;
  }) =>
    request<{
      deposit: { id: string; status: string; amountMinor: string | bigint };
      duplicate: boolean;
    }>("/payments/simulate-fiat-deposit", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  quote: (input: {
    userId: string;
    pair: string;
    side: "buy" | "sell";
    fromAmountMinor: string;
  }) =>
    request<{
      id: string;
      toAmountMinor: string;
      fromAmountMinor: string;
      expiresAt: string;
      ttlSeconds: number;
      pair: string;
      status: string;
    }>("/convert/quote", { method: "POST", body: JSON.stringify(input) }),

  acceptQuote: (input: { userId: string; quoteId: string }) =>
    request<{
      id: string;
      status: string;
      journalEntryId: string | null;
      toAmountMinor: string;
      fromAmountMinor: string;
      pair: string;
    }>("/convert/accept", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  history: (userId: string) =>
    request<{
      items: Array<{
        type: string;
        id: string;
        assetCode: string;
        amountMinor: string;
        status: string;
        createdAt: string;
        pair?: string;
      }>;
    }>(`/payments/history/${userId}`),

  signup: (input: {
    email: string;
    phone: string;
    password: string;
    countryCode: string;
    deviceFingerprint: string;
    platform?: string;
  }) =>
    request<{ accessToken: string; refreshToken: string }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  login: (input: {
    email: string;
    password: string;
    deviceFingerprint: string;
    totpCode?: string;
  }) =>
    request<{ accessToken: string; refreshToken: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  enrollTotp: (userId: string) =>
    request<{ secret: string; otpauth: string; note: string }>("/auth/totp/enroll", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),

  confirmTotp: (userId: string, code: string) =>
    request<{ enabled: boolean }>("/auth/totp/confirm", {
      method: "POST",
      body: JSON.stringify({ userId, code }),
    }),

  kycStatus: (userId: string) =>
    request<{
      kycTier: string;
      countryCode: string;
      requiredDocs: string[];
      latestCase: {
        id: string;
        status: string;
        tierTarget: string;
        createdAt: string;
      } | null;
    }>(`/kyc/${userId}`),

  startKyc: (userId: string, tierTarget: "L1" | "L2" = "L1") =>
    request<{
      case: { id: string; status: string; tierTarget: string };
      requiredDocs: string[];
      note: string;
    }>("/kyc/start", {
      method: "POST",
      body: JSON.stringify({ userId, tierTarget }),
    }),
};

const USER_KEY = "bitajo_user_id";

export function saveUserId(userId: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(USER_KEY, userId);
}

export function loadUserId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(USER_KEY);
}

export function requireUserId(): string {
  const id = loadUserId();
  if (!id) throw new Error("Sign in required");
  return id;
}

export function userIdFromAccessToken(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]!));
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function deviceFingerprint(): string {
  if (typeof window === "undefined") return "server";
  let fp = window.localStorage.getItem("bitajo_device_fp");
  if (!fp) {
    fp = `web-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    window.localStorage.setItem("bitajo_device_fp", fp);
  }
  return fp;
}

export function formatMinor(amountMinor: string, assetCode: string): string {
  const scale =
    assetCode === "BTC" ? 8 : assetCode === "USDT" || assetCode === "USDC" ? 6 : 2;
  const n = Number(amountMinor) / 10 ** scale;
  return n.toLocaleString(undefined, {
    minimumFractionDigits: Math.min(2, scale),
    maximumFractionDigits: scale,
  });
}
