const API_URL =
  (typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_URL) ||
  "http://localhost:3001";

let accessToken: string | null = null;
let refreshToken: string | null = null;
let userId: string | null = null;

export function setSession(token: string, id: string, refresh?: string) {
  accessToken = token;
  userId = id;
  if (refresh) refreshToken = refresh;
}

export function clearMemorySession() {
  accessToken = null;
  refreshToken = null;
  userId = null;
}

export function getUserId() {
  return userId;
}

export function getRefreshToken() {
  return refreshToken;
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

function deviceId() {
  return "expo-bitajo-device";
}

export const mobileApi = {
  signup: (input: {
    email: string;
    phone: string;
    password: string;
    countryCode: "NG" | "GH";
  }) =>
    request<{ accessToken: string; refreshToken: string }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        ...input,
        deviceFingerprint: deviceId(),
        platform: "expo",
      }),
    }),

  login: (email: string, password: string, totpCode?: string) =>
    request<{
      accessToken: string;
      refreshToken: string;
      newDevice?: boolean;
      withdrawCoolDownHours?: number;
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
        deviceFingerprint: deviceId(),
        totpCode,
      }),
    }),

  logout: (token: string) =>
    request<{ revoked: boolean }>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken: token }),
    }),

  setPin: (userId: string, pin: string) =>
    request<{ set: boolean }>("/auth/pin/set", {
      method: "POST",
      body: JSON.stringify({ userId, pin }),
    }),

  pinStatus: () => request<{ set: boolean }>("/auth/pin/status"),

  enrollTotp: (userId: string) =>
    request<{ secret: string; otpauth: string }>("/auth/totp/enroll", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),

  confirmTotp: (userId: string, code: string) =>
    request<{ enabled: boolean }>("/auth/totp/confirm", {
      method: "POST",
      body: JSON.stringify({ userId, code }),
    }),

  balances: (id: string) =>
    request<{
      homeFiat: string;
      countryCode: string;
      balances: Array<{ assetCode: string; available: number; availableMinor: string }>;
    }>(`/wallets/${id}`),

  ensureVirtualAccount: (userId: string) =>
    request<{
      accountNumber: string;
      bankName: string | null;
      accountName: string | null;
      assetCode: string;
    }>(`/wallets/${userId}/virtual-account`, { method: "POST" }),

  simulateDeposit: (userId: string, amountMinor: string, providerRef: string) =>
    request<{ deposit: { id: string; status: string } }>("/payments/simulate-fiat-deposit", {
      method: "POST",
      body: JSON.stringify({ userId, amountMinor, providerRef }),
    }),

  nameEnquiry: (input: { userId: string; bankCode: string; accountNumber: string }) =>
    request<{ accountName: string; matched: boolean }>("/payments/name-enquiry", {
      method: "POST",
      body: JSON.stringify(input),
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

  cryptoAddress: (input: {
    userId: string;
    assetCode: "BTC" | "USDT" | "USDC";
    network?: string;
  }) =>
    request<{ address: string; network: string; assetCode: string }>(
      "/payments/crypto-address",
      { method: "POST", body: JSON.stringify(input) },
    ),

  cryptoWithdraw: (input: {
    userId: string;
    assetCode: "BTC" | "USDT" | "USDC";
    amountMinor: string;
    destinationAddress: string;
    network?: string;
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{ withdrawal: { id: string; status: string } }>("/payments/crypto-withdraw", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  createQuote: (input: {
    userId: string;
    pair: string;
    side: "buy" | "sell";
    fromAmountMinor: string;
  }) =>
    request<{
      id: string;
      toAmountMinor: string;
      fromAmountMinor: string;
      status: string;
      pair: string;
    }>("/convert/quote", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  acceptQuote: (userId: string, quoteId: string) =>
    request<{
      id: string;
      status: string;
      fromAmountMinor: string;
      toAmountMinor: string;
      pair: string;
    }>("/convert/accept", {
      method: "POST",
      body: JSON.stringify({ userId, quoteId }),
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
        pair?: string;
      }>;
    }>(`/payments/history/${userId}`),

  transferLookup: (handle: string) =>
    request<{ userId: string; email: string; phone: string; countryCode: string }>(
      "/transfers/lookup",
      { method: "POST", body: JSON.stringify({ handle }) },
    ),

  transferSend: (input: {
    userId: string;
    toHandle?: string;
    toUserId?: string;
    assetCode: string;
    amountMinor: string;
    pin: string;
    memo?: string;
    idempotencyKey: string;
  }) =>
    request<{ transfer: { id: string; status: string } }>("/transfers/send", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  listCards: (userId: string) =>
    request<{
      items: Array<{ id: string; last4: string; status: string; currency?: string }>;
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

  topUpCard: (input: {
    userId: string;
    cardId: string;
    amountMinor: string;
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{ topUp: { id: string; amountMinor: string } }>("/cards/top-up", {
      method: "POST",
      body: JSON.stringify(input),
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

  giftCardCatalog: (userId: string) =>
    request<{
      products?: Array<{ productId: string; brand?: string; productName?: string }>;
      items?: Array<{ productId: string; brand?: string; productName?: string }>;
    }>(`/gift-cards/catalog/${userId}`),

  giftCardBuy: (input: {
    userId: string;
    productId?: string;
    brand?: string;
    faceValueMinor?: string;
    unitPrice?: string;
    idempotencyKey: string;
  }) =>
    request<{ order: { id: string; status: string } }>("/gift-cards/buy", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  ensureUsdAccount: (userId: string) =>
    request<{
      accountNumber: string;
      routingNumber: string;
      bankName: string;
      accountName: string;
    }>("/usd/receive-account", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),

  kycStatus: (userId: string) =>
    request<{
      kycTier: string;
      countryCode: string;
      requiredDocs: string[];
      latestCase: { id: string; status: string; tierTarget: string } | null;
    }>(`/kyc/${userId}`),

  startKyc: (userId: string, tierTarget: "L1" | "L2" = "L1") =>
    request<{
      case: { id: string; status: string };
      requiredDocs: string[];
    }>("/kyc/start", {
      method: "POST",
      body: JSON.stringify({ userId, tierTarget }),
    }),

  submitKycDoc: (input: {
    userId: string;
    caseId: string;
    docType: string;
    storageKey: string;
  }) =>
    request<{ document: { id: string } }>("/kyc/documents", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  submitKycLiveness: (input: {
    userId: string;
    caseId: string;
    selfieStorageKey: string;
  }) =>
    request<{ document: { id: string } }>("/kyc/liveness", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  decideKyc: (userId: string, caseId: string) =>
    request<{ case: { status: string }; kycTier: string }>("/kyc/decide", {
      method: "POST",
      body: JSON.stringify({ userId, caseId }),
    }),

  createSupportTicket: (input: { userId: string; subject: string; body: string }) =>
    request<{ ticket: { id: string; status: string } }>("/support/tickets", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  listSupportTickets: (userId: string) =>
    request<{
      items: Array<{ id: string; subject: string; status: string; createdAt: string }>;
    }>(`/support/tickets/${userId}`),

  listSavingsPlans: (userId: string) =>
    request<{
      items?: Array<{ id: string; assetCode: string; amountMinor: string; status: string }>;
      plans?: Array<{ id: string; assetCode: string; amountMinor: string; status: string }>;
    }>(`/savings/plans/${userId}`),

  createSavingsPlan: (input: {
    userId: string;
    assetCode: "USD" | "BTC";
    amountMinor: string;
    interval: "daily" | "weekly" | "monthly";
    label?: string;
  }) =>
    request<{ plan: { id: string; status: string } }>("/savings/plans", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  ensureReferralCode: (userId: string) =>
    request<{ code: { code: string } | string }>("/referrals/code", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),

  referralSummary: (userId: string) =>
    request<{
      code?: string | null;
      attributed?: number;
      rewardsPaid?: number;
      [key: string]: unknown;
    }>(`/referrals/summary/${userId}`),
};
