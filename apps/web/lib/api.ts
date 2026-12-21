import { readOpsStaffKey } from "@/lib/cms/ops-key";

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

function publicMessage(message: string, fallback: string): string {
  if (/prisma\.|Invalid `prisma|does not exist in the current database|P20\d\d/i.test(message)) {
    return "This page could not load your account data. Try again shortly.";
  }
  return message || fallback;
}

function messageFromBody(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const b = body as { message?: string | string[] };
  if (Array.isArray(b.message)) return publicMessage(b.message.join(", "), fallback);
  if (typeof b.message === "string") return publicMessage(b.message, fallback);
  return fallback;
}

const ACCESS_TOKEN_KEY = "bitajo_access_token";
const REFRESH_TOKEN_KEY = "bitajo_refresh_token";

const REMEMBER_KEY = "bitajo_remember";

function tokenStore(): Storage {
  if (window.localStorage.getItem(REMEMBER_KEY) === "0") return window.sessionStorage;
  return window.localStorage;
}

export function saveTokens(accessToken: string, refreshToken?: string, remember = true) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  const store = remember ? window.localStorage : window.sessionStorage;
  store.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) store.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function loadAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return tokenStore().getItem(ACCESS_TOKEN_KEY) ?? window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function loadRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    tokenStore().getItem(REFRESH_TOKEN_KEY) ??
    window.localStorage.getItem(REFRESH_TOKEN_KEY)
  );
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.localStorage.removeItem("bitajo_user_id");
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  void import("@/lib/firebase")
    .then((mod) => mod.signOutFirebase())
    .catch(() => undefined);
}

function rememberPreference(): boolean {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(REMEMBER_KEY) !== "0";
}

function isAuthExpiredMessage(message: string): boolean {
  return /id-token-expired|token has expired|expired access token|expired Firebase ID token|auth\/id-token/i.test(
    message,
  );
}

export async function loadFreshAccessToken(forceRefresh = false): Promise<string | null> {
  return resolveBearerToken(forceRefresh);
}

async function resolveBearerToken(forceRefresh = false): Promise<string | null> {
  if (typeof window !== "undefined") {
    try {
      const {
        isFirebaseAuthEnabled,
        getFirebaseIdToken,
        idTokenExpired,
        refreshFirebaseIdTokenWithRefreshToken,
      } = await import("@/lib/firebase");
      if (isFirebaseAuthEnabled()) {
        const idToken = await getFirebaseIdToken(forceRefresh);
        if (idToken) {
          saveTokens(idToken, loadRefreshToken() ?? undefined, rememberPreference());
          return idToken;
        }
        const storedRefresh = loadRefreshToken();
        if (storedRefresh) {
          const refreshed =
            await refreshFirebaseIdTokenWithRefreshToken(storedRefresh);
          if (refreshed) {
            saveTokens(
              refreshed.idToken,
              refreshed.refreshToken,
              rememberPreference(),
            );
            return refreshed.idToken;
          }
        }
        // Never send a stale Firebase ID token from storage when Auth is enabled.
        const stored = loadAccessToken();
        if (stored && !idTokenExpired(stored)) return stored;
        return null;
      }
    } catch {
      /* fall through to stored session token */
    }
  }
  const stored = loadAccessToken();
  if (!stored) return null;
  try {
    const { idTokenExpired } = await import("@/lib/firebase");
    if (idTokenExpired(stored)) return null;
  } catch {
    /* ignore */
  }
  return stored;
}

async function request<T>(path: string, init?: RequestInit, retried = false): Promise<T> {
  let res: Response;
  const token = await resolveBearerToken(retried);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (typeof window !== "undefined" && path.startsWith("/ops")) {
    const opsKey = readOpsStaffKey();
    if (opsKey) headers["x-ops-key"] = opsKey;
  }
  try {
    res = await fetch(`${API_URL}/v1${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiError(
      "Could not reach Sawa. Check your connection and try again.",
      0,
    );
  }
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message = messageFromBody(body, res.statusText);
    if (
      !retried &&
      res.status === 401 &&
      isAuthExpiredMessage(message) &&
      typeof window !== "undefined"
    ) {
      try {
        return await request<T>(path, init, true);
      } catch {
        clearSession();
        throw new ApiError(
          "Your session expired. Sign in again to continue.",
          401,
          body,
        );
      }
    }
    if (res.status === 401 && isAuthExpiredMessage(message)) {
      clearSession();
      throw new ApiError(
        "Your session expired. Sign in again to continue.",
        401,
        body,
      );
    }
    throw new ApiError(message, res.status, body);
  }
  return body as T;
}

export const api = {
  getBalances: (userId: string) =>
    request<{
      countryCode: string;
      homeFiat: string;
      foreignFiat: string;
      crossHoldEnabled: boolean;
      chainAddresses?: Array<{
        assetCode: string;
        network: string;
        address: string;
        memo: string | null;
        provider?: string;
      }>;
      balances: Array<{
        assetCode: string;
        availableMinor: string;
        available: number;
        isHomeFiat: boolean;
        isForeignFiat: boolean;
      }>;
    }>(`/wallets/${userId}`),

  ensureCryptoAddresses: (userId: string) =>
    request<{
      items: Array<{
        assetCode: string;
        network: string;
        address: string;
        memo: string | null;
        provider?: string;
      }>;
    }>(`/wallets/${userId}/crypto-addresses/ensure`, { method: "POST" }),

  ensureVirtualAccount: (userId: string) =>
    request<{
      accountNumber: string;
      bankName: string | null;
      accountName: string | null;
      assetCode: string;
      provider: string;
    }>(`/wallets/${userId}/virtual-account`, { method: "POST" }),

  enableCrossHold: (userId: string) =>
    request<{
      countryCode: string;
      homeFiat: string;
      foreignFiat: string;
      crossHoldEnabled: boolean;
      balances: Array<{
        assetCode: string;
        availableMinor: string;
        available: number;
        isHomeFiat: boolean;
        isForeignFiat: boolean;
      }>;
    }>(`/wallets/${userId}/cross-hold`, { method: "POST" }),

  cryptoAddress: (input: {
    userId: string;
    assetCode: "BTC" | "ETH" | "USDT" | "USDC";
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
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{
      payout: { id: string; status: string; amountMinor: string; assetCode: string };
      duplicate: boolean;
    }>("/payments/payout", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  cryptoWithdraw: (input: {
    userId: string;
    assetCode: "BTC" | "ETH" | "USDT" | "USDC";
    amountMinor: string;
    destinationAddress: string;
    network?: string;
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{
      withdrawal: { id: string; status: string; amountMinor: string; assetCode: string };
      duplicate: boolean;
    }>("/payments/crypto-withdraw", {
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
      fromAsset: string;
      toAsset: string;
      feeMinor?: string;
      feeBps?: number;
      grossToAmountMinor?: string;
      expiresAt: string;
      ttlSeconds: number;
      pair: string;
      status: string;
      requiresPin?: boolean;
      rateProvider?: string;
    }>("/convert/quote", { method: "POST", body: JSON.stringify(input) }),

  fxRates: () =>
    request<{
      source: "live";
      base: "USD";
      asOf: string;
      rates: Record<string, number>;
    }>("/convert/fx-rates"),

  acceptQuote: (input: { userId: string; quoteId: string; pin?: string }) =>
    request<{
      id: string;
      status: string;
      journalEntryId: string | null;
      toAmountMinor: string;
      fromAmountMinor: string;
      fromAsset: string;
      toAsset: string;
      pair: string;
    }>("/convert/accept", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  marketRates: () =>
    request<{
      usdNgn: number | null;
      btcUsd: number | null;
      usdtUsd: number | null;
      fx: Array<{ pair: string; buy: number; sell: number }>;
      assets: Array<{ symbol: string; priceUsd: number }>;
    }>("/markets/rates"),

  profile: (userId: string) =>
    request<{
      userId: string;
      email: string;
      avatarData: string | null;
      staffRole: string | null;
      kycTier?: string;
      handle: string | null;
      phone: string;
      countryCode?: string;
      countryChange?: {
        id: string;
        fromCountry: string;
        toCountry: string;
        status: string;
        checks: {
          email: boolean;
          phone: boolean;
          face: boolean;
          device: boolean;
        };
        createdAt: string;
      } | null;
    }>(`/account/profile/${userId}`),

  startCountryChange: (userId: string, toCountry: string) =>
    request<{
      request: {
        id: string;
        fromCountry: string;
        toCountry: string;
        status: string;
        checks: {
          email: boolean;
          phone: boolean;
          face: boolean;
          device: boolean;
        };
      };
      phoneOtpPreview?: string;
      message: string;
    }>(`/account/country-change/${userId}/start`, {
      method: "POST",
      body: JSON.stringify({ toCountry }),
    }),

  confirmCountryEmail: (userId: string, requestId: string, token: string) =>
    request<{ request: { id: string; status: string; checks: Record<string, boolean> } }>(
      `/account/country-change/${userId}/email`,
      { method: "POST", body: JSON.stringify({ requestId, token }) },
    ),

  confirmCountryPhone: (userId: string, requestId: string, otp: string) =>
    request<{ request: { id: string; status: string; checks: Record<string, boolean> } }>(
      `/account/country-change/${userId}/phone`,
      { method: "POST", body: JSON.stringify({ requestId, otp }) },
    ),

  confirmCountryFace: (userId: string, requestId: string, storageKey: string) =>
    request<{ request: { id: string; status: string; checks: Record<string, boolean> } }>(
      `/account/country-change/${userId}/face`,
      { method: "POST", body: JSON.stringify({ requestId, storageKey }) },
    ),

  confirmCountryDevice: (
    userId: string,
    requestId: string,
    deviceFingerprint: string,
    platform?: string,
  ) =>
    request<{ request: { id: string; status: string; checks: Record<string, boolean> } }>(
      `/account/country-change/${userId}/device`,
      {
        method: "POST",
        body: JSON.stringify({ requestId, deviceFingerprint, platform }),
      },
    ),

  applyCountryChange: (userId: string, requestId: string) =>
    request<{
      request: { id: string; status: string };
      countryCode: string;
      message: string;
    }>(`/account/country-change/${userId}/apply`, {
      method: "POST",
      body: JSON.stringify({ requestId }),
    }),

  setHandle: (userId: string, handle: string) =>
    request<{ handle: string | null }>(`/account/profile/${userId}/handle`, {
      method: "POST",
      body: JSON.stringify({ handle }),
    }),

  assistantAsk: (input: { userId: string; question: string }) =>
    request<{
      answer: string;
      citations: string[];
      actions: Array<{ label: string; href: string }>;
      escalateSuggested: boolean;
    }>("/assistant/ask", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  assistantEscalate: (input: { userId: string; question: string; transcript: string }) =>
    request<{ ticket: { id: string; status: string } }>("/assistant/escalate", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  saveAvatar: (userId: string, avatarData: string) =>
    request<{ avatarData: string | null }>(`/account/profile/${userId}/avatar`, {
      method: "POST",
      body: JSON.stringify({ avatarData }),
    }),

  notifications: (userId: string) =>
    request<{
      unread: number;
      items: Array<{
        id: string;
        title: string;
        detail: string;
        href: string;
        createdAt: string;
        read: boolean;
      }>;
    }>(`/account/notifications/${userId}`),

  markNotificationsRead: (userId: string) =>
    request<{ unread: number }>(`/account/notifications/${userId}/read`, {
      method: "POST",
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
        direction?: "in" | "out";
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

  /** Sync Firebase Auth identity → wallet User (Bearer = Firebase ID token). */
  ensureFirebaseUser: (input: {
    idToken: string;
    deviceFingerprint: string;
    phone?: string;
    countryCode?: string;
    phoneClaimToken?: string;
    platform?: string;
    totpCode?: string;
    challengeCode?: string;
    timezone?: string;
    locale?: string;
    areaCode?: string;
    imei?: string;
    city?: string;
    country?: string;
    region?: string;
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
        platform: input.platform,
        totpCode: input.totpCode,
        challengeCode: input.challengeCode,
        timezone: input.timezone,
        locale: input.locale,
        areaCode: input.areaCode,
        imei: input.imei,
        city: input.city,
        country: input.country,
        region: input.region,
      }),
    }),

  startPairing: (purpose: "signup" | "login") =>
    request<{ id: string; secret: string; purpose: string; expiresAt: string }>(
      "/auth/pair/start",
      { method: "POST", body: JSON.stringify({ purpose }) },
    ),

  pollPairing: (id: string, secret: string) =>
    request<{
      status: string;
      purpose?: string;
      userId?: string | null;
      idToken?: string | null;
      refreshToken?: string | null;
    }>(`/auth/pair/${id}/poll`, {
      method: "POST",
      body: JSON.stringify({ secret }),
    }),

  completePairing: (input: {
    id: string;
    secret: string;
    userId: string;
    idToken: string;
    refreshToken?: string;
  }) =>
    request<{ ok: boolean; purpose: string }>("/auth/pair/complete", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  sendPhoneOtp: (input: { phone: string; email?: string }) =>
    request<{
      phone: string;
      sent: boolean;
      channel: string;
      otpPreview?: string;
      message: string;
    }>("/auth/phone/otp/send", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  confirmPhoneOtp: (input: { phone: string; otp: string }) =>
    request<{ phone: string; phoneClaimToken: string; expiresInSeconds: number }>(
      "/auth/phone/otp/confirm",
      { method: "POST", body: JSON.stringify(input) },
    ),

  attestPresence: (input: {
    userId: string;
    method: "face" | "voice";
    deviceFingerprint: string;
  }) =>
    request<{
      presenceToken: string;
      method: string;
      expiresAt: string;
      ttlSeconds: number;
    }>("/auth/presence/attest", {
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

  firebaseStatus: () =>
    request<{ configured: boolean }>("/auth/firebase/status"),

  supabaseStatus: () =>
    request<{ configured: boolean }>("/auth/supabase/status"),

  refresh: (refreshToken: string) =>
    request<{ accessToken: string; refreshToken: string }>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    }),

  logout: (refreshToken: string) =>
    request<{ revoked: boolean }>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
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

  setPin: (userId: string, pin: string) =>
    request<{ set: boolean }>("/auth/pin/set", {
      method: "POST",
      body: JSON.stringify({ userId, pin }),
    }),

  pinStatus: () => request<{ set: boolean }>("/auth/pin/status"),

  kycStatus: (userId: string) =>
    request<{
      kycTier: string;
      countryCode: string;
      staffRole?: string | null;
      staffExempt?: boolean;
      requiredDocs: string[];
      latestCase: {
        id: string;
        status: string;
        tierTarget: string;
        createdAt: string;
        documents?: Array<{ docType: string }>;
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

  submitKycDoc: (input: {
    userId: string;
    caseId: string;
    docType: string;
    storageKey: string;
    idNumber?: string;
  }) =>
    request<{ document: { id: string; docType: string } }>("/kyc/documents", {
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

  /** @deprecated CRY-27 — always 403; use submitKycForReview */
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

  // —— Phase 2 ——
  ensureUsdAccount: (userId: string) =>
    request<{
      id: string;
      accountNumber: string;
      routingNumber: string;
      bankName: string;
      accountName: string;
      swiftCode: string | null;
      currency: "USD";
    }>("/usd/receive-account", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),

  simulateUsdInbound: (input: {
    userId: string;
    amountMinor: string;
    providerRef: string;
  }) =>
    request<{
      deposit: { id: string; status: string; amountMinor: string };
      duplicate: boolean;
    }>("/usd/simulate-inbound", {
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
        riskScore: number | null;
      };
      duplicate: boolean;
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

  giftCardCatalog: (
    userId: string,
    query?: { countryCode?: string; productName?: string },
  ) => {
    const qs = new URLSearchParams();
    if (query?.countryCode) qs.set("countryCode", query.countryCode);
    if (query?.productName) qs.set("productName", query.productName);
    const suffix = qs.toString() ? `?${qs}` : "";
    return request<{
      provider: string;
      items: Array<{
        productId: string;
        brand: string;
        productName: string;
        countryCode: string;
        currencyCode: string;
        denominationType: string;
        minAmount: number | null;
        maxAmount: number | null;
        fixedDenominations: number[];
        discountPercentage: number | null;
      }>;
    }>(`/gift-cards/catalog/${userId}${suffix}`);
  },

  giftCardBuy: (input: {
    userId: string;
    productId?: string;
    brand?: string;
    faceValueMinor?: string;
    unitPrice?: string;
    quantity?: number;
    recipientEmail?: string;
    idempotencyKey: string;
  }) =>
    request<{
      supported: boolean;
      provider?: string;
      providerRef?: string;
      productId?: string;
      status?: string;
      totalAmount?: number;
      currencyCode?: string;
      message?: string;
    }>("/gift-cards/buy", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  /** @deprecated use giftCardBuy */
  giftCardBuyStub: (input: {
    userId: string;
    brand: string;
    faceValueMinor: string;
    idempotencyKey: string;
  }) =>
    request<{
      supported: boolean;
      message?: string;
      status?: string;
      provider?: string;
    }>("/gift-cards/buy", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  billsCatalog: (userId: string) =>
    request<{
      countryCode: string;
      homeFiat: string;
      billers: Array<{
        billerId: string;
        name: string;
        category: string;
        assetCode: string;
        minAmountMinor: string;
        maxAmountMinor: string;
      }>;
    }>(`/bills/catalog/${userId}`),

  payBill: (input: {
    userId: string;
    billerId: string;
    customerRef: string;
    amountMinor: string;
    idempotencyKey: string;
  }) =>
    request<{
      payment: {
        id: string;
        status: string;
        billerName: string;
        amountMinor: string;
        token: string | null;
        assetCode: string;
      };
      duplicate: boolean;
    }>("/bills/pay", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  issueCard: (
    userId: string,
    displayName?: string,
    product?: string,
    shippingAddress?: {
      name: string;
      line1: string;
      city: string;
      country: string;
      postalCode?: string;
    },
  ) =>
    request<{
      card: {
        id: string;
        last4: string;
        status: string;
        expMonth: number;
        expYear: number;
        dailyLimitMinor: string;
        monthlyLimitMinor: string;
        pinSet: boolean;
        onlineEnabled: boolean;
        atmEnabled: boolean;
        product?: string;
        form?: string;
        color?: string;
      };
      duplicate: boolean;
    }>("/cards/issue", {
      method: "POST",
      body: JSON.stringify({ userId, displayName, product, shippingAddress }),
    }),

  cardProducts: (userId: string) =>
    request<{
      kycTier: string;
      items: Array<{
        product: string;
        form: string;
        color: string;
        label: string;
        minTier: string;
        dailyLimitMinor: string;
        monthlyLimitMinor: string;
        feeMinor: string;
        eligible: boolean;
      }>;
    }>(`/cards/products/${userId}`),

  listCards: (userId: string) =>
    request<{
      items: Array<{
        id: string;
        last4: string;
        status: string;
        expMonth: number;
        expYear: number;
        dailyLimitMinor: string;
        monthlyLimitMinor: string;
        pinSet: boolean;
        onlineEnabled: boolean;
        atmEnabled: boolean;
        mccBlocks: string[];
        product?: string;
        form?: string;
        color?: string;
        shippingStatus?: string | null;
      }>;
    }>(`/cards/${userId}`),

  freezeCard: (input: { userId: string; cardId: string; freeze: boolean }) =>
    request<{ card: { id: string; status: string; last4: string } }>("/cards/freeze", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  topUpCard: (input: {
    userId: string;
    cardId: string;
    amountMinor: string;
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{
      topUp: { id: string; amountMinor: string; cardBalanceMinor?: string };
      duplicate: boolean;
    }>("/cards/top-up", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  transferLookup: (handle: string) =>
    request<{
      userId: string;
      handle: string | null;
      email: string;
      phone: string;
      countryCode: string;
    }>("/transfers/lookup", {
      method: "POST",
      body: JSON.stringify({ handle }),
    }),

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
    request<{
      transfer: { id: string; status: string; amountMinor: string; assetCode?: string };
      duplicate: boolean;
      feeBps?: number;
      feeMinor?: string;
      fromAsset?: string;
    }>("/transfers/send", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  opsChangePhone: (userId: string, newPhone: string, note: string) =>
    request<{ id: string; phone: string }>(`/ops/users/${userId}/phone`, {
      method: "POST",
      body: JSON.stringify({ newPhone, note }),
    }),

  createSupportTicket: (input: { userId: string; subject: string; body: string }) =>
    request<{ ticket: { id: string; status: string; subject: string } }>(
      "/support/tickets",
      { method: "POST", body: JSON.stringify(input) },
    ),

  listSupportTickets: (userId: string) =>
    request<{ items: Array<{ id: string; subject: string; status: string; createdAt: string }> }>(
      `/support/tickets/${userId}`,
    ),

  setCardControls: (input: {
    userId: string;
    cardId: string;
    dailyLimitMinor?: string;
    monthlyLimitMinor?: string;
    onlineEnabled?: boolean;
    atmEnabled?: boolean;
    mccBlocks?: string[];
  }) =>
    request<{
      card: {
        id: string;
        dailyLimitMinor: string;
        monthlyLimitMinor: string;
        onlineEnabled: boolean;
        atmEnabled: boolean;
        mccBlocks: string[];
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
    request<{
      challengeId: string;
      status: string;
      acsUrl: string | null;
    }>("/cards/3ds/create", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  resolve3ds: (input: {
    userId: string;
    challengeId: string;
    approve: boolean;
  }) =>
    request<{ challengeId: string; status: string }>("/cards/3ds/resolve", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  // —— Phase 3 ——
  createSavingsPlan: (input: {
    userId: string;
    assetCode: "USD" | "BTC";
    amountMinor: string;
    interval: "daily" | "weekly" | "monthly";
    label?: string;
    goalTargetMinor?: string;
  }) =>
    request<{
      plan: {
        id: string;
        assetCode: string;
        amountMinor: string;
        interval: string;
        status: string;
        nextRunAt: string;
        goalTargetMinor?: string | null;
      };
    }>("/savings/plans", { method: "POST", body: JSON.stringify(input) }),

  listSavingsPlans: (userId: string) =>
    request<{
      items: Array<{
        id: string;
        assetCode: string;
        amountMinor: string;
        interval: string;
        goalTargetMinor?: string | null;
        status: string;
        nextRunAt: string;
      }>;
    }>(`/savings/plans/${userId}`),

  runSavings: (input: {
    userId: string;
    planId: string;
    idempotencyKey: string;
  }) =>
    request<{
      execution: { id: string; status: string; amountMinor: string; assetCode: string };
      duplicate: boolean;
    }>("/savings/run", { method: "POST", body: JSON.stringify(input) }),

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

  createCheckout: (input: {
    merchantUserId: string;
    organizationId?: string;
    assetCode: string;
    amountMinor: string;
    description?: string;
    idempotencyKey: string;
  }) =>
    request<{
      session: {
        id: string;
        status: string;
        amountMinor: string;
        assetCode: string;
        expiresAt: string;
      };
      widgetUrl: string;
      duplicate: boolean;
    }>("/checkout/sessions", { method: "POST", body: JSON.stringify(input) }),

  getCheckout: (sessionId: string) =>
    request<{
      session: {
        id: string;
        status: string;
        amountMinor: string;
        assetCode: string;
        description: string | null;
        merchantUserId: string | null;
        expiresAt: string;
      };
    }>(`/checkout/sessions/${sessionId}`),

  payCheckout: (input: { sessionId: string; payerUserId: string }) =>
    request<{
      session: { id: string; status: string; amountMinor: string; assetCode: string };
    }>("/checkout/pay", { method: "POST", body: JSON.stringify(input) }),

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

  qualifyReferral: (refereeUserId: string) =>
    request<{
      reward: { id: string; status: string; amountMinor: string };
      duplicate: boolean;
    }>("/referrals/qualify", {
      method: "POST",
      body: JSON.stringify({ refereeUserId }),
    }),

  referralSummary: (userId: string) =>
    request<{
      code: string | null;
      invited: number;
      rewards: Array<{ id: string; status: string; amountMinor: string; assetCode: string }>;
    }>(`/referrals/summary/${userId}`),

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
    }>("/business/organizations", { method: "POST", body: JSON.stringify(input) }),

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
    }>("/business/api-keys", { method: "POST", body: JSON.stringify(input) }),

  registerWebhook: (input: {
    userId: string;
    organizationId: string;
    url: string;
    events: string[];
  }) =>
    request<{
      endpoint: { id: string; url: string };
      secret: string;
    }>("/business/webhooks", { method: "POST", body: JSON.stringify(input) }),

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

  // —— Phase 5 ——
  opsDashboard: () =>
    request<{
      brand: string;
      counts: {
        users: number;
        creditedDeposits: number;
        giftCardFraudQueue: number;
        organizations: number;
      };
      corridors: {
        live: Array<{ countryCode: string; enabled: boolean }>;
        expansion: Array<{
          countryCode: string;
          enabled: boolean;
          status: string;
          corridorFlag: string;
        }>;
      };
    }>("/ops/dashboard"),

  opsFlags: () =>
    request<{
      items: Array<{ key: string; enabled: boolean; defaultOff: boolean }>;
    }>("/ops/flags"),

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

  opsMe: () =>
    request<{
      role: string | null;
      via: string | null;
      userId: string | null;
    }>("/ops/me"),

  opsScreeningHits: () =>
    request<{
      items: Array<{
        id: string;
        userId: string | null;
        kycCaseId: string | null;
        listName: string;
        createdAt: string;
      }>;
    }>("/ops/screening-hits"),

  opsClearScreeningHit: (input: { hitId: string; note?: string }) =>
    request<{ hit: { id: string; cleared: boolean } }>("/ops/screening-hits/clear", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  opsSetStaffRole: (input: {
    userId?: string;
    email?: string;
    role: "VIEWER" | "ANALYST" | "ADMIN" | "NONE";
  }) =>
    request<{ user: { id: string; email: string; staffRole: string | null } }>(
      "/ops/staff/role",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  opsAudit: () =>
    request<{
      items: Array<{
        id: string;
        action: string;
        entityType: string;
        createdAt: string;
      }>;
    }>("/ops/audit"),

  opsUsers: (query?: { q?: string; tier?: string }) => {
    const params = new URLSearchParams();
    if (query?.q) params.set("q", query.q);
    if (query?.tier) params.set("tier", query.tier);
    const qs = params.toString();
    return request<{
      items: Array<{
        id: string;
        email: string;
        phone: string;
        countryCode: string;
        kycTier: string;
        staffRole: string | null;
        crossHoldEnabled: boolean;
        totpEnabled: boolean;
        createdAt: string;
        updatedAt: string;
      }>;
    }>(`/ops/users${qs ? `?${qs}` : ""}`);
  },

  opsUser: (userId: string) =>
    request<{
      user: {
        id: string;
        email: string;
        phone: string;
        countryCode: string;
        kycTier: string;
        staffRole: string | null;
        crossHoldEnabled: boolean;
        totpEnabled: boolean;
        createdAt: string;
        updatedAt?: string;
        handle?: string | null;
        phoneVerifiedAt?: string | null;
        wallets: Array<{ assetCode: string; availableMinor: string; heldMinor: string }>;
        kycCases: Array<{
          id: string;
          status: string;
          tierTarget: string;
          createdAt: string;
          decidedAt: string | null;
        }>;
        devices?: Array<{
          id: string;
          fingerprint: string;
          platform: string | null;
          lastIp: string | null;
          city: string | null;
          country: string | null;
          region: string | null;
          areaCode: string | null;
          imei: string | null;
          userAgent: string | null;
          timezone: string | null;
          lastSeenAt: string;
        }>;
        sessions?: Array<{
          id: string;
          ip: string | null;
          city: string | null;
          country: string | null;
          region: string | null;
          areaCode: string | null;
          fingerprint: string | null;
          imei: string | null;
          userAgent: string | null;
          createdAt: string;
        }>;
        virtualCards?: Array<{
          id: string;
          last4: string;
          status: string;
          product: string;
          form: string;
          color: string;
          shippingStatus: string | null;
        }>;
        auditEvents?: Array<{
          id: string;
          action: string;
          entityType: string;
          ip: string | null;
          createdAt: string;
        }>;
        deposits?: Array<{
          id: string;
          assetCode: string;
          amountMinor: string;
          status: string;
          createdAt: string;
        }>;
        payouts?: Array<{
          id: string;
          assetCode: string;
          amountMinor: string;
          status: string;
          createdAt: string;
        }>;
      };
    }>(`/ops/users/${userId}`),

  opsKycQueue: (status?: string) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return request<{
      items: Array<{
        id: string;
        userId: string;
        email: string;
        phone: string;
        countryCode: string;
        tierTarget: string;
        currentTier: string;
        status: string;
        createdAt: string;
        waitingMinutes: number;
        docs: string[];
        openHits: string[];
      }>;
    }>(`/ops/kyc/queue${qs}`);
  },

  opsKycCase: (caseId: string) =>
    request<{
      case: {
        id: string;
        userId: string;
        status: string;
        tierTarget: string;
        countryCode: string;
        decisionNote: string | null;
        createdAt: string;
        user: {
          id: string;
          email: string;
          phone: string;
          kycTier: string;
          countryCode: string;
        };
        documents: Array<{ id: string; docType: string; storageKey: string; createdAt: string }>;
        hits: Array<{ id: string; listName: string; cleared: boolean }>;
      };
      requiredDocs: string[];
    }>(`/ops/kyc/cases/${caseId}`),

  opsKycReview: (caseId: string, input: { decision: "APPROVE" | "REJECT"; note?: string }) =>
    request<{ case: { id: string; status: string }; kycTier: string | null }>(
      `/ops/kyc/cases/${caseId}/review`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  opsTransactions: (query?: { q?: string; product?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (query?.q) params.set("q", query.q);
    if (query?.product) params.set("product", query.product);
    if (query?.status) params.set("status", query.status);
    const qs = params.toString();
    return request<{
      items: Array<{
        id: string;
        type: string;
        user: string;
        assetCode: string;
        amountMinor: string;
        feeMinor: string;
        status: string;
        createdAt: string;
      }>;
    }>(`/ops/transactions${qs ? `?${qs}` : ""}`);
  },

  opsWithdrawals: () =>
    request<{
      items: Array<{
        id: string;
        kind: "payout" | "crypto";
        user: string;
        phone: string;
        assetCode: string;
        amountMinor: string;
        destination: string;
        reasonHeld: string;
        risk: string;
        createdAt: string;
      }>;
    }>("/ops/withdrawals"),

  opsWithdrawalReview: (
    id: string,
    input: { kind: "payout" | "crypto"; decision: "APPROVE" | "REJECT" },
  ) =>
    request<{ kind: string; id: string; status: string }>(
      `/ops/withdrawals/${id}/review`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  opsTreasury: () =>
    request<{
      wallets: Array<{
        assetCode: string;
        network: string;
        hotMinor: string;
        coldMinor: string;
        targetHotMinor: string;
        liabilitiesMinor: string;
        hotVsTarget: string;
      }>;
      proofOfReservesPct: number;
      note: string;
    }>("/ops/treasury"),

  opsTickets: (status?: string) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return request<{
      items: Array<{
        id: string;
        subject: string;
        status: string;
        countryCode: string;
        email: string;
        phone: string;
        createdAt: string;
        ageMinutes: number;
      }>;
    }>(`/ops/tickets${qs}`);
  },

  opsRates: () =>
    request<{
      config: {
        usdNgnBase: number;
        btcUsd: number;
        usdtUsd: number;
        crypto: Array<{
          asset: string;
          marketUsd: number;
          buySpreadPct: number;
          sellSpreadPct: number;
          live: boolean;
        }>;
        fx: Array<{
          pair: string;
          buy: number;
          sell: number;
          buySpreadPct?: number;
          sellSpreadPct?: number;
          maxSpreadPct?: number;
        }>;
        giftCards: Array<{
          card: string;
          country: string;
          type: string;
          rateNgnPerUsd: number;
          active: boolean;
        }>;
        giftCardMargins?: {
          sellMarkupPct: number;
          sellFixedFeeMinor: number;
          buyMarkupPct: number;
        };
        fees: {
          ngnWithdrawalMinor: number;
          freeWithdrawalsPerMonth: number;
          usdDepositFeePct: number;
          cardCreationUsdMinor: number;
          cardMonthlyUsdMinor: number;
          cardFundingPct: number;
          convertFeeBps?: number;
          billFeePct?: number;
        };
        updatedAt: string;
      };
      quotes: Array<{
        id: string;
        pair: string;
        side: string;
        fromAsset: string;
        toAsset: string;
        fromAmountMinor: string;
        toAmountMinor: string;
        rateScaled: string;
        feeMinor: string;
        expiresAt: string;
        createdAt: string;
      }>;
      sample: { USD_NGN: number; BTC_USD: number; USDT_USD: number };
      note: string;
    }>("/ops/rates"),

  opsSaveRates: (input: Record<string, unknown>) =>
    request<{ config: Record<string, unknown> }>("/ops/rates", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  opsStaff: () =>
    request<{
      items: Array<{
        id: string;
        email: string;
        phone: string;
        staffRole: string | null;
        updatedAt: string;
      }>;
      matrix: Array<{
        permission: string;
        VIEWER: boolean;
        ANALYST: boolean;
        ADMIN: boolean;
      }>;
    }>("/ops/staff"),

  opsCards: (status?: string) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return request<{
      kpis: {
        activeCards: number;
        topUps7dCount: number;
        topUps7dMinor: string;
        issuerBalanceNote: string;
      };
      items: Array<{
        id: string;
        last4: string;
        brand: string;
        status: string;
        currency: string;
        email: string;
        phone: string;
        countryCode: string;
        dailyLimitMinor: string;
        onlineEnabled: boolean;
        createdAt: string;
      }>;
    }>(`/ops/cards${qs}`);
  },

  opsFreezeCard: (cardId: string, freeze: boolean) =>
    request<{ card: { id: string; last4: string; status: string } }>(
      `/ops/cards/${cardId}/freeze`,
      {
        method: "POST",
        body: JSON.stringify({ freeze }),
      },
    ),

  opsBills: () =>
    request<{
      routing: Array<{
        category: string;
        primary: string;
        fallback: string;
        commission: string;
        enabled: boolean;
        successPct1h: number | null;
      }>;
      payments: Array<{
        id: string;
        email: string;
        category: string;
        billerName: string;
        assetCode: string;
        amountMinor: string;
        status: string;
        provider: string;
        createdAt: string;
      }>;
      updatedAt: string;
    }>("/ops/bills"),

  opsSaveBillsRouting: (
    categories: Array<{
      category: string;
      primary: string;
      fallback: string;
      commission: string;
      enabled: boolean;
    }>,
  ) =>
    request<{ routing: { categories: typeof categories; updatedAt: string } }>(
      "/ops/bills/routing",
      {
        method: "POST",
        body: JSON.stringify({ categories }),
      },
    ),

  opsPromotions: () =>
    request<{
      config: {
        referral: {
          referrerRewardUsdMinor: number;
          newUserRewardUsdMinor: number;
          qualifyingTradeUsdMinor: number;
          live: boolean;
        };
        codes: Array<{
          code: string;
          offer: string;
          used: number;
          cap: number;
          endsAt: string;
          status: string;
        }>;
        broadcasts: Array<{
          id: string;
          title: string;
          message: string;
          audience: string;
          channels: string[];
          sendAt: string;
          status: string;
          createdAt: string;
        }>;
        updatedAt: string;
      };
      stats: { activeCodes: number; attributions: number; rewardsPending: number };
    }>("/ops/promotions"),

  opsSavePromotions: (input: {
    referral?: {
      referrerRewardUsdMinor: number;
      newUserRewardUsdMinor: number;
      qualifyingTradeUsdMinor: number;
      live: boolean;
    };
    codes?: Array<{
      code: string;
      offer: string;
      used: number;
      cap: number;
      endsAt: string;
      status: "Live" | "Scheduled" | "Ended";
    }>;
  }) =>
    request<{ config: Record<string, unknown> }>("/ops/promotions", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  opsScheduleBroadcast: (input: {
    title: string;
    message: string;
    audience: string;
    channels: string[];
    sendAt: string;
  }) =>
    request<{ broadcast: { id: string; title: string; sendAt: string } }>(
      "/ops/promotions/broadcast",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  opsReports: () =>
    request<{
      generatedAt: string;
      revenueProxy: {
        creditedDeposits: number;
        settledGiftCards: number;
        settledBills: number;
      };
      liabilities: Array<{
        assetCode: string;
        availableMinor: string;
        heldMinor: string;
      }>;
      growth: { users: number; organizations: number; activeCards: number };
      ops: { pendingPayouts: number };
      note: string;
    }>("/ops/reports"),

  opsUpdateTicket: (
    ticketId: string,
    input: { status?: string; reply?: string },
  ) =>
    request<{
      ticket: {
        id: string;
        subject: string;
        body: string;
        status: string;
        email: string;
        phone: string;
      };
    }>(`/ops/tickets/${ticketId}`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  opsPlatform: () =>
    request<{
      platform: {
        switches: {
          cryptoBuySell: boolean;
          nairaWithdrawals: boolean;
          giftCardTrades: boolean;
          virtualCards: boolean;
          newSignups: boolean;
          maintenanceMode: boolean;
        };
        limitsNgn: Array<{
          tier: string;
          dailyMinor: number | null;
          monthlyMinor: number | null;
        }>;
        assets: string[];
        security: {
          requireStaff2fa: boolean;
          officeIpAllowList: boolean;
          twoPersonAboveMinor: number;
          sessionTimeoutMinutes: number;
        };
        updatedAt: string;
      };
      liveFlags: Record<string, boolean>;
    }>("/ops/platform"),

  opsSavePlatform: (input: {
    platform: {
      switches: {
        cryptoBuySell: boolean;
        nairaWithdrawals: boolean;
        giftCardTrades: boolean;
        virtualCards: boolean;
        newSignups: boolean;
        maintenanceMode: boolean;
      };
      limitsNgn: Array<{
        tier: string;
        dailyMinor: number | null;
        monthlyMinor: number | null;
      }>;
      assets: string[];
      security: {
        requireStaff2fa: boolean;
        officeIpAllowList: boolean;
        twoPersonAboveMinor: number;
        sessionTimeoutMinutes: number;
      };
      updatedAt?: string;
    };
    syncFlags?: boolean;
  }) =>
    request<{ platform: { updatedAt: string } }>("/ops/platform", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  travelRuleEvaluate: (input: {
    transferId: string;
    assetCode: "BTC" | "ETH" | "USDT" | "USDC";
    amountMinor: string;
    amountUsdMinor: string;
    originatorName: string;
    originatorAccountRef: string;
    beneficiaryName: string;
    beneficiaryAccountRef: string;
  }) =>
    request<{
      enabled: boolean;
      message: { status: string; note: string; id: string };
    }>("/travel-rule/evaluate", {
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

  createMoneyRequest: (input: {
    userId: string;
    toHandle?: string;
    splitHandles?: string[];
    assetCode: string;
    amountMinor: string;
    note?: string;
  }) =>
    request<{
      items: Array<{
        id: string;
        toHandle: string | null;
        assetCode: string;
        amountMinor: string;
        status: string;
        splitGroupId: string | null;
      }>;
      splitGroupId: string | null;
    }>("/lifestyle/requests", { method: "POST", body: JSON.stringify(input) }),

  listMoneyRequests: (userId: string) =>
    request<{
      items: Array<{
        id: string;
        fromUserId: string;
        toUserId: string | null;
        toHandle: string | null;
        assetCode: string;
        amountMinor: string;
        note: string | null;
        status: string;
        direction: "in" | "out";
        createdAt: string;
      }>;
    }>(`/lifestyle/requests/${userId}`),

  cancelMoneyRequest: (userId: string, requestId: string) =>
    request<{ request: { id: string; status: string } }>("/lifestyle/requests/cancel", {
      method: "POST",
      body: JSON.stringify({ userId, requestId }),
    }),

  payMoneyRequest: (input: {
    userId: string;
    requestId: string;
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{
      request: { id: string; status: string };
      transfer: { id: string; amountMinor: string };
    }>("/lifestyle/requests/pay", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  createRecurring: (input: {
    userId: string;
    toHandle: string;
    assetCode: string;
    amountMinor: string;
    interval: "daily" | "weekly" | "monthly";
    memo?: string;
  }) =>
    request<{
      item: {
        id: string;
        assetCode: string;
        amountMinor: string;
        interval: string;
        status: string;
        nextRunAt: string;
      };
    }>("/lifestyle/recurring", { method: "POST", body: JSON.stringify(input) }),

  listRecurring: (userId: string) =>
    request<{
      items: Array<{
        id: string;
        toUserId: string;
        assetCode: string;
        amountMinor: string;
        interval: string;
        status: string;
        nextRunAt: string;
        memo: string | null;
      }>;
    }>(`/lifestyle/recurring/${userId}`),

  setRecurringStatus: (
    userId: string,
    id: string,
    status: "ACTIVE" | "PAUSED" | "CANCELLED",
  ) =>
    request<{ item: { id: string; status: string } }>("/lifestyle/recurring/status", {
      method: "POST",
      body: JSON.stringify({ userId, id, status }),
    }),

  runRecurring: (input: {
    userId: string;
    id: string;
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{
      item: { id: string; nextRunAt: string };
      transfer: { id: string; amountMinor: string };
    }>("/lifestyle/recurring/run", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  createSubscription: (input: {
    userId: string;
    merchantName: string;
    category?: string;
    assetCode: string;
    amountMinor: string;
    interval: "daily" | "weekly" | "monthly";
    autoPay?: boolean;
    note?: string;
  }) =>
    request<{
      item: {
        id: string;
        merchantName: string;
        amountMinor: string;
        assetCode: string;
        interval: string;
        status: string;
      };
    }>("/lifestyle/subscriptions", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  listSubscriptions: (userId: string) =>
    request<{
      items: Array<{
        id: string;
        merchantName: string;
        category: string | null;
        assetCode: string;
        amountMinor: string;
        interval: string;
        status: string;
        nextChargeAt: string | null;
        autoPay: boolean;
        note: string | null;
      }>;
    }>(`/lifestyle/subscriptions/${userId}`),

  setSubscriptionStatus: (
    userId: string,
    id: string,
    status: "ACTIVE" | "PAUSED" | "CANCELLED",
  ) =>
    request<{ item: { id: string; status: string } }>("/lifestyle/subscriptions/status", {
      method: "POST",
      body: JSON.stringify({ userId, id, status }),
    }),

  listP2pOffers: (userId?: string) =>
    request<{
      feeBpsDefault: number;
      items: Array<{
        id: string;
        sellAsset: string;
        sellAmountMinor: string;
        wantAsset: string;
        wantAmountMinor: string;
        feeBps: number;
        feeMinor: string;
        status: string;
        note: string | null;
        mine: boolean;
        role: "maker" | "taker" | null;
      }>;
    }>(`/p2p/offers${userId ? `?userId=${encodeURIComponent(userId)}` : ""}`),

  listMyP2pOffers: (userId: string) =>
    request<{
      items: Array<{
        id: string;
        sellAsset: string;
        sellAmountMinor: string;
        wantAsset: string;
        wantAmountMinor: string;
        feeBps: number;
        feeMinor: string;
        status: string;
        note: string | null;
        mine: boolean;
        role: "maker" | "taker" | null;
      }>;
    }>(`/p2p/offers/mine/${userId}`),

  createP2pOffer: (input: {
    userId: string;
    sellAsset: string;
    sellAmountMinor: string;
    wantAsset: string;
    wantAmountMinor: string;
    note?: string;
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{ offer: { id: string; status: string }; duplicate: boolean }>("/p2p/offers", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  cancelP2pOffer: (input: { userId: string; offerId: string; pin: string }) =>
    request<{ offer: { id: string; status: string } }>("/p2p/offers/cancel", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  takeP2pOffer: (input: {
    userId: string;
    offerId: string;
    pin: string;
    idempotencyKey: string;
  }) =>
    request<{ offer: { id: string; status: string } }>("/p2p/offers/take", {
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

export { deviceFingerprint } from "@/lib/device-telemetry";

export function formatMinor(amountMinor: string, assetCode: string): string {
  const scale =
    assetCode === "BTC" || assetCode === "ETH"
      ? 8
      : assetCode === "USDT" || assetCode === "USDC"
        ? 6
        : assetCode === "UGX" || assetCode === "RWF"
          ? 0
          : 2;
  const n = Number(amountMinor) / 10 ** scale;
  return n.toLocaleString(undefined, {
    minimumFractionDigits: Math.min(2, scale),
    maximumFractionDigits: scale,
  });
}
