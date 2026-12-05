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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}/v1${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(body?.message ?? res.statusText, res.status, body);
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
    request<{ address: string; network: string; assetCode: string; memo?: string }>(
      "/payments/crypto-address",
      { method: "POST", body: JSON.stringify(input) },
    ),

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
    request<{ payout: { id: string; status: string }; duplicate: boolean }>(
      "/payments/payout",
      { method: "POST", body: JSON.stringify(input) },
    ),

  simulateDeposit: (input: {
    userId: string;
    amountMinor: string;
    providerRef: string;
  }) =>
    request("/payments/simulate-fiat-deposit", {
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
    }>("/convert/quote", { method: "POST", body: JSON.stringify(input) }),

  acceptQuote: (input: { userId: string; quoteId: string }) =>
    request("/convert/accept", {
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
      }>;
    }>(`/payments/history/${userId}`),

  signup: (input: {
    email: string;
    phone: string;
    password: string;
    countryCode: string;
    deviceFingerprint: string;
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

/** Decode user id from access token payload (dev JWT). */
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
