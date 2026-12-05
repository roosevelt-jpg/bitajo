const API_URL =
  (typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_URL) ||
  "http://localhost:3001";

let accessToken: string | null = null;
let userId: string | null = null;

export function setSession(token: string, id: string) {
  accessToken = token;
  userId = id;
}

export function getUserId() {
  return userId;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(`${API_URL}/v1${path}`, { ...init, headers });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      typeof body?.message === "string"
        ? body.message
        : Array.isArray(body?.message)
          ? body.message.join(", ")
          : res.statusText;
    throw new Error(msg || "Request failed");
  }
  return body as T;
}

export const mobileApi = {
  login: (email: string, password: string, deviceFingerprint: string) =>
    request<{ accessToken: string; refreshToken: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, deviceFingerprint }),
    }),
  balances: (id: string) =>
    request<{
      homeFiat: string;
      balances: Array<{ assetCode: string; available: number }>;
    }>(`/wallets/${id}`),
  simulateDeposit: (userId: string, amountMinor: string, providerRef: string) =>
    request<{ deposit: { id: string; status: string } }>("/payments/simulate-fiat-deposit", {
      method: "POST",
      body: JSON.stringify({ userId, amountMinor, providerRef }),
    }),
  createQuote: (
    userId: string,
    pair: string,
    side: "buy" | "sell",
    fromAmountMinor: string,
  ) =>
    request<{ quote: { id: string; toAmountMinor: string; fromAmountMinor: string } }>(
      "/convert/quote",
      {
        method: "POST",
        body: JSON.stringify({ userId, pair, side, fromAmountMinor }),
      },
    ),
  acceptQuote: (userId: string, quoteId: string) =>
    request<{
      quote: {
        id: string;
        status: string;
        fromAmountMinor: string;
        toAmountMinor: string;
      };
    }>("/convert/accept", {
      method: "POST",
      body: JSON.stringify({ userId, quoteId }),
    }),
  payout: (input: {
    userId: string;
    bankCode: string;
    accountNumber: string;
    amountMinor: string;
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{ payout: { id: string; status: string } }>("/payments/payout", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  listCards: (userId: string) =>
    request<{
      items: Array<{ id: string; last4: string; status: string }>;
    }>(`/cards/${userId}`),
  issueCard: (userId: string) =>
    request<{ card: { id: string; last4: string; status: string } }>("/cards/issue", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),
  freezeCard: (userId: string, cardId: string, freeze: boolean) =>
    request<{ card: { id: string; last4: string; status: string } }>("/cards/freeze", {
      method: "POST",
      body: JSON.stringify({ userId, cardId, freeze }),
    }),
  billsCatalog: (userId: string) =>
    request<{
      billers: Array<{ billerId: string; name: string; category: string }>;
    }>(`/bills/catalog/${userId}`),
  payBill: (input: {
    userId: string;
    billerId: string;
    customerRef: string;
    amountMinor: string;
    idempotencyKey: string;
  }) =>
    request<{ payment: { id: string; status: string } }>("/bills/pay", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  history: (userId: string) =>
    request<{
      items: Array<{
        id: string;
        type: string;
        status: string;
        amountMinor?: string;
        assetCode?: string;
        createdAt: string;
      }>;
    }>(`/payments/history/${userId}`),
};
