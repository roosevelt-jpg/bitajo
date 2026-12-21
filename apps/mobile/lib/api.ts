import {
  idTokenExpired,
  isFirebaseAuthEnabled,
  refreshFirebaseIdToken,
} from "./firebase";
import { saveSecureSession } from "./secure-session";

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

let opsKey = "";

export function setOpsKey(key: string) {
  opsKey = key;
}

async function ensureFreshAccessToken(): Promise<string | null> {
  if (!accessToken) return null;
  if (!isFirebaseAuthEnabled() || !refreshToken) return accessToken;
  if (!idTokenExpired(accessToken)) return accessToken;
  const next = await refreshFirebaseIdToken(refreshToken);
  accessToken = next.idToken;
  refreshToken = next.refreshToken;
  if (userId) {
    await saveSecureSession({
      accessToken,
      refreshToken,
      userId,
    });
  }
  return accessToken;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  const token = await ensureFreshAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (path.startsWith("/ops") && opsKey) headers["x-ops-key"] = opsKey;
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
  signup: (input: {
    email: string;
    phone: string;
    password: string;
    countryCode: "NG" | "GH";
    deviceFingerprint: string;
  }) =>
    request<{ accessToken: string; refreshToken: string }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        ...input,
        platform: "expo",
      }),
    }),

  login: (
    email: string,
    password: string,
    deviceFingerprint: string,
    totpCode?: string,
  ) =>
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
        deviceFingerprint,
        totpCode,
      }),
    }),

  ensureFirebaseUser: (input: {
    idToken: string;
    deviceFingerprint: string;
    phone?: string;
    countryCode?: string;
    phoneClaimToken?: string;
    platform?: string;
    timezone?: string;
    locale?: string;
    imei?: string;
  }) =>
    request<{
      userId: string;
      email: string;
      countryCode: string;
      firebaseUid: string;
      created: boolean;
    }>("/auth/firebase/ensure", {
      method: "POST",
      headers: { Authorization: `Bearer ${input.idToken}` },
      body: JSON.stringify({
        deviceFingerprint: input.deviceFingerprint,
        phone: input.phone,
        countryCode: input.countryCode,
        phoneClaimToken: input.phoneClaimToken,
        platform: input.platform ?? "expo",
        timezone: input.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        locale: input.locale,
        imei: input.imei,
      }),
    }),

  completePairing: (input: {
    id: string;
    secret: string;
    userId: string;
    idToken: string;
    refreshToken?: string;
  }) =>
    request<{ ok: boolean }>("/auth/pair/complete", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  sendPhoneOtp: (input: { phone: string; email?: string }) =>
    request<{
      phone: string;
      sent: boolean;
      otpPreview?: string;
      message: string;
    }>("/auth/phone/otp/send", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  confirmPhoneOtp: (input: { phone: string; otp: string }) =>
    request<{ phone: string; phoneClaimToken: string }>(
      "/auth/phone/otp/confirm",
      { method: "POST", body: JSON.stringify(input) },
    ),

  attestPresence: (input: {
    userId: string;
    method: "face" | "voice";
    deviceFingerprint: string;
  }) =>
    request<{ presenceToken: string; method: string }>("/auth/presence/attest", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  requestEmailVerification: (idToken: string) =>
    request<{ queued: boolean; alreadyVerified?: boolean }>(
      "/auth/email/verification",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}` },
      },
    ),

  requestPasswordReset: (email: string) =>
    request<{ queued: boolean }>("/auth/email/password-reset", {
      method: "POST",
      body: JSON.stringify({ email }),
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
      foreignFiat: string;
      crossHoldEnabled: boolean;
      countryCode: string;
      chainAddresses?: Array<{
        assetCode: string;
        network: string;
        address: string;
        memo: string | null;
      }>;
      balances: Array<{
        assetCode: string;
        available: number;
        availableMinor: string;
        isHomeFiat?: boolean;
        isForeignFiat?: boolean;
      }>;
    }>(`/wallets/${id}`),

  ensureCryptoAddresses: (userId: string) =>
    request<{
      items: Array<{
        assetCode: string;
        network: string;
        address: string;
        memo: string | null;
      }>;
    }>(`/wallets/${userId}/crypto-addresses/ensure`, { method: "POST" }),

  ensureVirtualAccount: (userId: string) =>
    request<{
      accountNumber: string;
      bankName: string | null;
      accountName: string | null;
      assetCode: string;
    }>(`/wallets/${userId}/virtual-account`, { method: "POST" }),

  enableCrossHold: (userId: string) =>
    request<{
      homeFiat: string;
      foreignFiat: string;
      crossHoldEnabled: boolean;
      countryCode: string;
      balances: Array<{ assetCode: string; available: number; availableMinor: string }>;
    }>(`/wallets/${userId}/cross-hold`, { method: "POST" }),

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
    assetCode: "BTC" | "ETH" | "USDT" | "USDC";
    network?: string;
  }) =>
    request<{ address: string; network: string; assetCode: string }>(
      "/payments/crypto-address",
      { method: "POST", body: JSON.stringify(input) },
    ),

  cryptoWithdraw: (input: {
    userId: string;
    assetCode: "BTC" | "ETH" | "USDT" | "USDC";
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

  marketRates: () =>
    request<{
      base: string;
      updatedAt: string;
      usdNgn: number;
      btcUsd: number;
      usdtUsd: number;
      assets: Array<{
        symbol: string;
        priceUsd: number;
        changePct: number;
        live: boolean;
        buySpreadPct: number | null;
        sellSpreadPct: number | null;
      }>;
      fx: Array<{ pair: string; buy: number; sell: number }>;
    }>("/markets/rates"),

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
      fromAsset?: string;
      toAsset?: string;
      status: string;
      pair: string;
      requiresPin?: boolean;
    }>("/convert/quote", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  fxRates: () =>
    request<{
      source: "live";
      base: "USD";
      asOf: string;
      rates: Record<string, number>;
    }>("/convert/fx-rates"),

  acceptQuote: (
    userId: string,
    quoteId: string,
    opts?: { pin?: string },
  ) =>
    request<{
      id: string;
      status: string;
      fromAmountMinor: string;
      toAmountMinor: string;
      fromAsset?: string;
      toAsset?: string;
      pair: string;
    }>("/convert/accept", {
      method: "POST",
      body: JSON.stringify({ userId, quoteId, pin: opts?.pin }),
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
    toAssetCode?: string;
    amountMinor: string;
    pin: string;
    memo?: string;
    idempotencyKey: string;
    presenceToken: string;
    deviceFingerprint?: string;
  }) =>
    request<{ transfer: { id: string; status: string; amountMinor?: string } }>(
      "/transfers/send",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  listCards: (userId: string) =>
    request<{
      items: Array<{
        id: string;
        last4: string;
        status: string;
        currency?: string;
        expMonth?: number;
        expYear?: number;
        dailyLimitMinor?: string;
        monthlyLimitMinor?: string;
        pinSet?: boolean;
        onlineEnabled?: boolean;
        atmEnabled?: boolean;
      }>;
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
    request<{ topUp: { id: string; amountMinor: string; cardBalanceMinor?: string } }>(
      "/cards/top-up",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  setCardControls: (input: {
    userId: string;
    cardId: string;
    dailyLimitMinor?: string;
    monthlyLimitMinor?: string;
    onlineEnabled?: boolean;
    atmEnabled?: boolean;
  }) =>
    request<{
      card: {
        id: string;
        dailyLimitMinor: string;
        monthlyLimitMinor: string;
        onlineEnabled: boolean;
        atmEnabled: boolean;
      };
    }>("/cards/controls", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  setCardPin: (input: { userId: string; cardId: string; pinBlock: string }) =>
    request<{ card: { id: string; pinSet: boolean } }>("/cards/pin", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  create3ds: (input: {
    userId: string;
    cardId: string;
    amountMinor: string;
    merchantName: string;
  }) =>
    request<{ challengeId: string; status: string; acsUrl: string | null }>(
      "/cards/3ds/create",
      { method: "POST", body: JSON.stringify(input) },
    ),

  resolve3ds: (input: { userId: string; challengeId: string; approve: boolean }) =>
    request<{ challengeId: string; status: string }>("/cards/3ds/resolve", {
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

  giftCardCatalog: (userId: string, countryCode?: string) => {
    const qs = countryCode ? `?countryCode=${countryCode}` : "";
    return request<{
      provider: string;
      items: Array<{
        productId: string;
        brand: string;
        productName: string;
        minAmount: number | null;
        maxAmount: number | null;
        fixedDenominations: number[];
      }>;
    }>(`/gift-cards/catalog/${userId}${qs}`);
  },

  giftCardBuy: (input: {
    userId: string;
    productId?: string;
    brand?: string;
    faceValueMinor?: string;
    unitPrice?: string;
    quantity?: number;
    idempotencyKey: string;
  }) =>
    request<{
      order?: { id: string; status: string };
      status?: string;
      message?: string;
    }>("/gift-cards/buy", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  giftCardSell: (input: {
    userId: string;
    brand: string;
    faceValueMinor: string;
    codeOrImageRef: string;
    idempotencyKey: string;
  }) =>
    request<{
      order: {
        id: string;
        brand: string;
        status: string;
        settlementAsset: string;
        settlementMinor: string;
        fraudDecision: string | null;
      };
    }>("/gift-cards/sell", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  giftCardOrders: (userId: string) =>
    request<{
      items: Array<{
        id: string;
        brand: string;
        status: string;
        settlementAsset: string;
        settlementMinor: string;
        createdAt: string;
      }>;
    }>(`/gift-cards/orders/${userId}`),

  ensureUsdAccount: (userId: string) =>
    request<{
      accountNumber: string;
      routingNumber: string;
      bankName: string;
      accountName: string;
      swiftCode?: string | null;
    }>("/usd/receive-account", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),

  simulateUsdInbound: (input: {
    userId: string;
    amountMinor: string;
    providerRef: string;
  }) =>
    request<{ deposit: { id: string; status: string } }>("/usd/simulate-inbound", {
      method: "POST",
      body: JSON.stringify(input),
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
    idNumber?: string;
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

  submitKycForReview: (userId: string, caseId: string) =>
    request<{ case: { status: string }; kycTier: string; submitted: boolean }>(
      "/kyc/submit",
      {
        method: "POST",
        body: JSON.stringify({ userId, caseId }),
      },
    ),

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
      items: Array<{
        id: string;
        assetCode: string;
        amountMinor: string;
        interval: string;
        status: string;
        nextRunAt?: string;
        label?: string;
      }>;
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

  pauseSavings: (userId: string, planId: string) =>
    request<{ plan: { id: string; status: string } }>("/savings/plans/pause", {
      method: "POST",
      body: JSON.stringify({ userId, planId }),
    }),

  resumeSavings: (userId: string, planId: string) =>
    request<{ plan: { id: string; status: string } }>("/savings/plans/resume", {
      method: "POST",
      body: JSON.stringify({ userId, planId }),
    }),

  runSavings: (input: { userId: string; planId: string; idempotencyKey: string }) =>
    request<{ execution: { id: string; status: string } }>("/savings/run", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  unlockSavings: (input: {
    userId: string;
    assetCode: "USD" | "BTC";
    amountMinor: string;
    idempotencyKey: string;
  }) =>
    request<{ amountMinor: string; assetCode: string }>("/savings/unlock", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  ensureReferralCode: (userId: string) =>
    request<{ code: { code: string } }>("/referrals/code", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),

  applyReferral: (input: { refereeUserId: string; code: string }) =>
    request<{ duplicate: boolean }>("/referrals/apply", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  referralSummary: (userId: string) =>
    request<{
      code: string | null;
      invited: number;
      rewards: Array<{ id: string; status: string; amountMinor: string; assetCode: string }>;
    }>(`/referrals/summary/${userId}`),

  createCheckout: (input: {
    merchantUserId: string;
    organizationId?: string;
    assetCode: string;
    amountMinor: string;
    description?: string;
    idempotencyKey: string;
  }) =>
    request<{
      session: { id: string; status: string; amountMinor: string; assetCode: string };
      widgetUrl: string;
    }>("/checkout/sessions", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  getCheckout: (sessionId: string) =>
    request<{
      session: {
        id: string;
        status: string;
        amountMinor: string;
        assetCode: string;
        description: string | null;
      };
    }>(`/checkout/sessions/${sessionId}`),

  payCheckout: (input: { sessionId: string; payerUserId: string }) =>
    request<{ session: { id: string; status: string } }>("/checkout/pay", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  createOrg: (input: {
    userId: string;
    name: string;
    countryCode: "NG" | "GH";
    sandbox?: boolean;
  }) =>
    request<{
      organization: {
        id: string;
        name: string;
        countryCode: string;
        sandbox: boolean;
        kybStatus?: string;
      };
    }>("/business/organizations", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  listOrgs: (userId: string) =>
    request<{
      items: Array<{
        role: string;
        organization: {
          id: string;
          name: string;
          countryCode: string;
          sandbox: boolean;
          kybStatus?: string;
        };
      }>;
    }>(`/business/organizations/${userId}`),

  submitKyb: (input: {
    userId: string;
    organizationId: string;
    companyName: string;
    registrationNo: string;
  }) =>
    request<{ kyb: { id: string; status: string } }>("/business/kyb", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  createApiKey: (input: {
    userId: string;
    organizationId: string;
    name: string;
  }) =>
    request<{
      apiKey: { id: string; keyPrefix: string; name: string };
      secret: string;
    }>("/business/api-keys", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  registerWebhook: (input: {
    userId: string;
    organizationId: string;
    url: string;
    events: string[];
  }) =>
    request<{ endpoint: { id: string; url: string }; secret: string }>(
      "/business/webhooks",
      { method: "POST", body: JSON.stringify(input) },
    ),

  businessPortal: (userId: string, organizationId: string) =>
    request<{
      organization: { id: string; name: string; sandbox: boolean; countryCode: string };
      apiKeyCount: number;
      webhookCount: number;
      kybStatus: string;
      corridors: string[];
    }>(`/business/portal/${userId}/${organizationId}`),

  deliverWebhooks: (organizationId: string) =>
    request<{ delivered: Array<{ deliveryId: string; status: string }> }>(
      `/business/webhooks/deliver/${organizationId}`,
      { method: "POST" },
    ),

  assistantAsk: (userId: string, question: string) =>
    request<{
      answer: string;
      citations: string[];
      actions: Array<{ label: string; href: string }>;
      escalateSuggested: boolean;
    }>("/assistant/ask", {
      method: "POST",
      body: JSON.stringify({ userId, question }),
    }),

  assistantEscalate: (userId: string, question: string, transcript: string) =>
    request<{ ticket: { id: string; status: string } }>("/assistant/escalate", {
      method: "POST",
      body: JSON.stringify({ userId, question, transcript }),
    }),

  opsMe: () =>
    request<{ role: string | null; via: string | null; userId: string | null }>("/ops/me"),

  opsDashboard: () =>
    request<{
      counts: {
        users: number;
        creditedDeposits: number;
        giftCardFraudQueue: number;
        organizations: number;
      };
    }>("/ops/dashboard"),

  opsFlags: () =>
    request<{ items: Array<{ key: string; enabled: boolean; defaultOff: boolean }> }>(
      "/ops/flags",
    ),

  opsSetFlag: (input: { key: string; enabled: boolean }) =>
    request<{ key: string; enabled: boolean }>("/ops/flags", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  opsFraudQueue: () =>
    request<{
      items: Array<{
        id: string;
        brand: string;
        riskScore: number | null;
        countryCode: string;
        settlementAsset: string;
        settlementMinor: string;
      }>;
    }>("/ops/gift-card-fraud-queue"),

  opsScreeningHits: () =>
    request<{
      items: Array<{ id: string; listName: string; userId: string | null; createdAt: string }>;
    }>("/ops/screening-hits"),

  opsClearScreeningHit: (input: { hitId: string; note?: string }) =>
    request<{ hit: { id: string; cleared: boolean } }>("/ops/screening-hits/clear", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  giftCardApprove: (orderId: string) =>
    request<{ order: { id: string; status: string } }>("/gift-cards/fraud-queue/approve", {
      method: "POST",
      body: JSON.stringify({ orderId }),
    }),

  giftCardReject: (orderId: string) =>
    request<{ order: { id: string; status: string } }>("/gift-cards/fraud-queue/reject", {
      method: "POST",
      body: JSON.stringify({ orderId }),
    }),
};
