export type ApiEndpoint = {
  method: "GET" | "POST";
  path: string;
  auth: string;
  purpose: string;
  /** Request body or query fields as JSON (null for empty GET). */
  request: Record<string, unknown> | null;
  /** Example success response JSON. */
  response: Record<string, unknown>;
};

export type BusinessProductDoc = {
  slug: string;
  title: string;
  summary: string;
  endpoints: ApiEndpoint[];
};

const keyAuth = "Bearer API key from the merchant dashboard";
const sessionAuth = "Signed-in merchant or user session";

export const BUSINESS_PRODUCTS: BusinessProductDoc[] = [
  {
    slug: "payouts",
    title: "Payouts API",
    summary:
      "Send naira, cedi and shilling payouts from a merchant treasury. Sandbox keys can call these routes while you integrate. Live keys stay in the merchant dashboard and are never shown on this page.",
    endpoints: [
      {
        method: "POST",
        path: "/v1/business/sandbox/payouts",
        auth: keyAuth,
        purpose: "Create a sandbox payout. The payout currency is the organization's home fiat.",
        request: {
          amountMinor: "100000",
          bankCode: "058",
          accountNumber: "0123456789",
          accountName: "Ada Okafor",
          idempotencyKey: "payout-1001",
        },
        response: {
          payout: {
            id: "pay_sandbox_01",
            status: "SUBMITTED",
            amountMinor: "100000",
            assetCode: "GHS",
            providerRef: "sbx_payout-1001",
          },
          duplicate: false,
        },
      },
      {
        method: "POST",
        path: "/v1/business/payouts",
        auth: keyAuth,
        purpose:
          "Create a live payout with a live key. Sandbox keys are rejected. Requires approved KYB.",
        request: {
          amountMinor: "100000",
          bankCode: "058",
          accountNumber: "0123456789",
          accountName: "Ada Okafor",
          idempotencyKey: "payout-live-1001",
        },
        response: {
          payout: {
            id: "pay_live_01",
            status: "SUBMITTED",
            amountMinor: "100000",
            assetCode: "NGN",
            providerRef: "prv_abc123",
          },
          duplicate: false,
        },
      },
      {
        method: "POST",
        path: "/v1/payments/name-enquiry",
        auth: sessionAuth,
        purpose: "Resolve an account name before a payout.",
        request: {
          userId: "usr_…",
          bankCode: "058",
          accountNumber: "0123456789",
        },
        response: {
          accountName: "ADA OKAFOR",
          bankCode: "058",
          accountNumber: "0123456789",
          matched: true,
        },
      },
      {
        method: "POST",
        path: "/v1/payments/payout",
        auth: sessionAuth,
        purpose:
          "Start a wallet payout for a signed-in user. Requires KYC L1, a 6-digit PIN, and available home-fiat balance.",
        request: {
          userId: "usr_…",
          amountMinor: "50000",
          bankCode: "058",
          accountNumber: "0123456789",
          pin: "123456",
          idempotencyKey: "user-payout-1",
        },
        response: {
          payout: {
            id: "pay_user_01",
            status: "SUBMITTED",
            amountMinor: "50000",
            assetCode: "NGN",
          },
        },
      },
      {
        method: "GET",
        path: "/v1/payments/history/:userId",
        auth: sessionAuth,
        purpose: "List payout and payment history for a user.",
        request: null,
        response: {
          items: [
            {
              id: "pay_user_01",
              type: "payout",
              status: "SUBMITTED",
              amountMinor: "50000",
              assetCode: "GHS",
              direction: "out",
              createdAt: "2026-12-16T08:00:00.000Z",
            },
          ],
        },
      },
    ],
  },
  {
    slug: "wallets",
    title: "Wallets API",
    summary:
      "Read balances, issue a virtual account, and create a crypto deposit address. Merchant keys are created in the dashboard. This page lists the calls only.",
    endpoints: [
      {
        method: "GET",
        path: "/v1/business/sandbox/wallet",
        auth: keyAuth,
        purpose: "Read the sandbox treasury balance for the API key's organization.",
        request: null,
        response: {
          organizationId: "org_…",
          sandbox: true,
          wallets: [
            { assetCode: "GHS", availableMinor: "0", heldMinor: "0" },
            { assetCode: "USDT", availableMinor: "0", heldMinor: "0" },
          ],
        },
      },
      {
        method: "GET",
        path: "/v1/wallets/:userId",
        auth: sessionAuth,
        purpose: "List wallet balances for a user.",
        request: null,
        response: {
          countryCode: "GH",
          homeFiat: "GHS",
          foreignFiat: "NGN",
          crossHoldEnabled: false,
          balances: [
            {
              assetCode: "GHS",
              availableMinor: "150000",
              heldMinor: "0",
              available: 1500,
              isHomeFiat: true,
              isForeignFiat: false,
            },
          ],
        },
      },
      {
        method: "POST",
        path: "/v1/wallets/:userId/virtual-account",
        auth: sessionAuth,
        purpose: "Create or return the user's local virtual account.",
        request: {},
        response: {
          bankName: "Sawa Mock Bank GH",
          accountNumber: "8301229744",
          accountName: "Sawa/user",
          assetCode: "GHS",
          countryCode: "GH",
          active: true,
        },
      },
      {
        method: "POST",
        path: "/v1/wallets/:userId/cross-hold",
        auth: sessionAuth,
        purpose:
          "Enable holding both naira and cedi balances. Requires KYC L1. The request body is ignored.",
        request: {},
        response: {
          countryCode: "GH",
          homeFiat: "GHS",
          foreignFiat: "NGN",
          crossHoldEnabled: true,
          balances: [],
        },
      },
      {
        method: "POST",
        path: "/v1/wallets/crypto-address",
        auth: sessionAuth,
        purpose: "Issue a deposit address.",
        request: {
          userId: "usr_…",
          assetCode: "USDT",
          network: "TRC20",
        },
        response: {
          address: "TXyz…",
          network: "TRC20",
          assetCode: "USDT",
          memo: null,
        },
      },
      {
        method: "POST",
        path: "/v1/payments/crypto-address",
        auth: sessionAuth,
        purpose: "Issue a crypto address through the payments API.",
        request: {
          userId: "usr_…",
          assetCode: "USDT",
          network: "TRC20",
        },
        response: {
          address: "TXyz…",
          network: "TRC20",
          assetCode: "USDT",
        },
      },
    ],
  },
  {
    slug: "cards",
    title: "Cards API",
    summary:
      "Issue USD virtual cards and set freeze, top-up, spend controls, PIN and 3-D Secure. Card actions run for a signed-in user. Merchant API keys are managed in the dashboard.",
    endpoints: [
      {
        method: "GET",
        path: "/v1/business/sandbox/cards",
        auth: keyAuth,
        purpose: "List sandbox cards for the API key's organization.",
        request: null,
        response: {
          organizationId: "org_…",
          items: [
            {
              id: "card_…",
              last4: "2041",
              status: "ACTIVE",
              currency: "USD",
            },
          ],
        },
      },
      {
        method: "POST",
        path: "/v1/cards/issue",
        auth: sessionAuth,
        purpose: "Issue a card. Requires KYC L1.",
        request: { userId: "usr_…", displayName: "Ama Mensah" },
        response: {
          card: {
            id: "card_…",
            last4: "2041",
            status: "ACTIVE",
            currency: "USD",
            balanceMinor: "0",
          },
        },
      },
      {
        method: "GET",
        path: "/v1/cards/:userId",
        auth: sessionAuth,
        purpose: "List a user's cards.",
        request: null,
        response: {
          items: [
            {
              id: "card_…",
              last4: "2041",
              status: "ACTIVE",
              currency: "USD",
              balanceMinor: "24810",
            },
          ],
        },
      },
      {
        method: "POST",
        path: "/v1/cards/freeze",
        auth: sessionAuth,
        purpose: "Freeze or unfreeze a card.",
        request: { userId: "usr_…", cardId: "card_…", freeze: true },
        response: { card: { id: "card_…", status: "FROZEN" } },
      },
      {
        method: "POST",
        path: "/v1/cards/top-up",
        auth: sessionAuth,
        purpose: "Top up a card. PIN is 6 digits. Requires an issued card and wallet balance.",
        request: {
          userId: "usr_…",
          cardId: "card_…",
          amountMinor: "2500",
          pin: "123456",
          idempotencyKey: "card-topup-1",
        },
        response: {
          card: { id: "card_…", balanceMinor: "27310" },
          journalId: "jrn_…",
        },
      },
      {
        method: "POST",
        path: "/v1/cards/controls",
        auth: sessionAuth,
        purpose: "Set daily and monthly limits and online or ATM spend.",
        request: {
          userId: "usr_…",
          cardId: "card_…",
          dailyLimitMinor: "50000",
          monthlyLimitMinor: "500000",
          onlineEnabled: true,
          atmEnabled: false,
        },
        response: {
          controls: {
            dailyLimitMinor: "50000",
            monthlyLimitMinor: "500000",
            onlineEnabled: true,
            atmEnabled: false,
          },
        },
      },
      {
        method: "POST",
        path: "/v1/cards/pin",
        auth: sessionAuth,
        purpose: "Set a card PIN block.",
        request: { userId: "usr_…", cardId: "card_…", pinBlock: "1234" },
        response: { ok: true },
      },
      {
        method: "POST",
        path: "/v1/cards/3ds/create",
        auth: sessionAuth,
        purpose: "Create a 3-D Secure challenge.",
        request: {
          userId: "usr_…",
          cardId: "card_…",
          amountMinor: "1999",
          merchantName: "Example Shop",
        },
        response: {
          challenge: {
            id: "3ds_…",
            status: "PENDING",
            amountMinor: "1999",
            merchantName: "Example Shop",
          },
        },
      },
      {
        method: "POST",
        path: "/v1/cards/3ds/resolve",
        auth: sessionAuth,
        purpose: "Approve or decline a 3-D Secure challenge.",
        request: {
          userId: "usr_…",
          challengeId: "3ds_…",
          approve: true,
        },
        response: { challenge: { id: "3ds_…", status: "APPROVED" } },
      },
    ],
  },
  {
    slug: "ramp",
    title: "On and off ramp",
    summary:
      "Quote and accept crypto-to-fiat and fiat-to-crypto conversions with a locked rate. Quotes for merchant integrations use the sandbox API key from the dashboard.",
    endpoints: [
      {
        method: "POST",
        path: "/v1/business/sandbox/crypto/quote",
        auth: keyAuth,
        purpose: "Quote a sandbox conversion.",
        request: {
          pair: "USDT/GHS",
          side: "sell",
          amountMinor: "100000000",
        },
        response: {
          pair: "USDT/GHS",
          side: "sell",
          amountMinor: "100000000",
          rateScaled: "1600000000",
          rateProvider: "mock-crypto",
          expiresAt: "2026-12-16T08:00:30.000Z",
          sandbox: true,
          note: "Indicative sandbox quote",
        },
      },
      {
        method: "POST",
        path: "/v1/convert/quote",
        auth: sessionAuth,
        purpose: "Create a quote. Pair format is BASE/QUOTE. Requires KYC L1.",
        request: {
          userId: "usr_…",
          pair: "USDT/GHS",
          side: "sell",
          fromAmountMinor: "100000000",
        },
        response: {
          quote: {
            id: "qt_…",
            pair: "USDT/GHS",
            side: "sell",
            fromAmountMinor: "100000000",
            toAmountMinor: "1532000",
            feeBps: 50,
            expiresAt: "2026-12-16T08:00:30.000Z",
            signature: "sig_…",
          },
        },
      },
      {
        method: "POST",
        path: "/v1/convert/accept",
        auth: sessionAuth,
        purpose: "Accept a quote. Requires KYC L1 and available balance. PIN is required for fiat FX.",
        request: {
          userId: "usr_…",
          quoteId: "qt_…",
          pin: "123456",
        },
        response: {
          conversion: {
            id: "cnv_…",
            status: "SETTLED",
            fromAmountMinor: "100000000",
            toAmountMinor: "1532000",
          },
        },
      },
      {
        method: "POST",
        path: "/v1/payments/crypto-withdraw",
        auth: sessionAuth,
        purpose: "Start a crypto withdrawal. Requires KYC L1, a 6-digit PIN, and available balance.",
        request: {
          userId: "usr_…",
          assetCode: "USDT",
          network: "TRC20",
          destinationAddress: "TXyz…",
          amountMinor: "50000000",
          pin: "123456",
          idempotencyKey: "crypto-out-1",
        },
        response: {
          withdrawal: {
            id: "cwd_…",
            status: "SUBMITTED",
            amountMinor: "50000000",
            assetCode: "USDT",
          },
        },
      },
    ],
  },
  {
    slug: "bills",
    title: "Bills API",
    summary:
      "Load the bill catalog and pay airtime, data, power and TV from a wallet balance. Sandbox catalog reads use the merchant API key from the dashboard.",
    endpoints: [
      {
        method: "GET",
        path: "/v1/business/sandbox/bills/catalog",
        auth: keyAuth,
        purpose: "Read the sandbox bill catalog for the API key's organization.",
        request: null,
        response: {
          organizationId: "org_…",
          countryCode: "GH",
          billers: [
            {
              billerId: "gh-mtn-airtime",
              name: "MTN Ghana Airtime",
              category: "airtime",
              assetCode: "GHS",
            },
          ],
        },
      },
      {
        method: "GET",
        path: "/v1/bills/catalog/:userId",
        auth: sessionAuth,
        purpose: "Read the bill catalog for a user.",
        request: null,
        response: {
          countryCode: "GH",
          homeFiat: "GHS",
          billers: [
            {
              billerId: "gh-mtn-airtime",
              name: "MTN Ghana Airtime",
              category: "airtime",
              assetCode: "GHS",
              minAmountMinor: "100",
              maxAmountMinor: "50000",
            },
          ],
        },
      },
      {
        method: "POST",
        path: "/v1/bills/pay",
        auth: sessionAuth,
        purpose: "Pay a bill. Requires KYC L1 and available balance.",
        request: {
          userId: "usr_…",
          billerId: "gh-mtn-airtime",
          customerRef: "0244123456",
          amountMinor: "1000",
          idempotencyKey: "bill-1",
        },
        response: {
          payment: {
            id: "bill_…",
            status: "SETTLED",
            amountMinor: "1000",
            assetCode: "GHS",
            providerRef: "prv_bill_1",
          },
        },
      },
      {
        method: "GET",
        path: "/v1/bills/history/:userId",
        auth: sessionAuth,
        purpose: "List bill payments for a user.",
        request: null,
        response: {
          items: [
            {
              id: "bill_…",
              billerId: "gh-mtn-airtime",
              status: "SETTLED",
              amountMinor: "1000",
              createdAt: "2026-12-16T08:00:00.000Z",
            },
          ],
        },
      },
    ],
  },
  {
    slug: "checkout",
    title: "Checkout widget",
    summary:
      "Create a checkout session, load the embed script, and pay a session. Session reads and the embed script are public. Creating sessions with an API key uses the sandbox checkout route. Live keys stay in the dashboard.",
    endpoints: [
      {
        method: "POST",
        path: "/v1/business/sandbox/checkout/sessions",
        auth: keyAuth,
        purpose: "Create a checkout session with a merchant API key.",
        request: {
          assetCode: "USDT",
          amountMinor: "2500",
          description: "Invoice #1042",
          successUrl: "https://merchant.example/success",
          cancelUrl: "https://merchant.example/cancel",
          idempotencyKey: "ck_invoice_1042",
        },
        response: {
          session: {
            id: "cks_…",
            organizationId: "org_…",
            merchantUserId: "usr_…",
            assetCode: "USDT",
            amountMinor: "2500",
            status: "OPEN",
            description: "Invoice #1042",
            expiresAt: "2026-12-16T08:30:00.000Z",
          },
          widgetUrl: "/checkout/cks_…",
          duplicate: false,
        },
      },
      {
        method: "POST",
        path: "/v1/checkout/sessions",
        auth: sessionAuth,
        purpose: "Create a checkout session as a signed-in merchant.",
        request: {
          merchantUserId: "usr_…",
          organizationId: "org_…",
          assetCode: "GHS",
          amountMinor: "15000",
          description: "Pay link",
          successUrl: "https://merchant.example/success",
          cancelUrl: "https://merchant.example/cancel",
          idempotencyKey: "ck_session_1",
        },
        response: {
          session: {
            id: "cks_…",
            assetCode: "GHS",
            amountMinor: "15000",
            status: "OPEN",
          },
          widgetUrl: "/checkout/cks_…",
          duplicate: false,
        },
      },
      {
        method: "GET",
        path: "/v1/checkout/sessions/:sessionId",
        auth: "Public. The session id is the capability.",
        purpose: "Read a checkout session for the widget.",
        request: null,
        response: {
          session: {
            id: "cks_…",
            assetCode: "USDT",
            amountMinor: "2500",
            status: "OPEN",
            description: "Invoice #1042",
            expiresAt: "2026-12-16T08:30:00.000Z",
          },
        },
      },
      {
        method: "GET",
        path: "/v1/checkout/embed.js",
        auth: "Public",
        purpose: "Load the embeddable checkout script.",
        request: null,
        response: {
          note: "Returns application/javascript. Use SawaCheckout.mount('#pay', sessionId) or data-sawa-checkout attributes.",
        },
      },
      {
        method: "POST",
        path: "/v1/checkout/pay",
        auth: sessionAuth,
        purpose:
          "Pay a checkout session. The payer must be a different signed-in user with available balance.",
        request: {
          sessionId: "cks_…",
          payerUserId: "usr_…",
        },
        response: {
          session: {
            id: "cks_…",
            status: "PAID",
            paidAt: "2026-12-16T08:05:00.000Z",
          },
        },
      },
    ],
  },
  {
    slug: "plugins",
    title: "Plugins and embeds",
    summary:
      "Drop-in checkout for websites, WordPress, Shopify, WooCommerce, and React. Create a session with your API key, then mount the widget or redirect to hosted checkout.",
    endpoints: [
      {
        method: "GET",
        path: "/v1/checkout/embed.js",
        auth: "Public",
        purpose: "Browser embed script for plugins and custom sites.",
        request: null,
        response: {
          note: "Returns application/javascript and defines SawaCheckout.mount, SawaCheckout.createSession, and SawaCheckout.open.",
        },
      },
      {
        method: "POST",
        path: "/v1/business/sandbox/checkout/sessions",
        auth: keyAuth,
        purpose: "Server-side session create used by all plugins.",
        request: {
          assetCode: "USD",
          amountMinor: "1999",
          description: "Order #8821",
          idempotencyKey: "order_8821",
        },
        response: {
          session: { id: "cks_…", status: "OPEN", amountMinor: "1999", assetCode: "USD" },
          widgetUrl: "/checkout/cks_…",
          duplicate: false,
        },
      },
      {
        method: "POST",
        path: "/v1/business/webhooks",
        auth: sessionAuth,
        purpose: "Register a webhook endpoint for checkout.paid and payout.settled.",
        request: {
          userId: "usr_…",
          organizationId: "org_…",
          url: "https://merchant.example/webhooks/sawa",
          events: ["checkout.paid", "payout.settled"],
        },
        response: {
          endpoint: {
            id: "wh_…",
            url: "https://merchant.example/webhooks/sawa",
            events: ["checkout.paid", "payout.settled"],
            active: true,
          },
          secret: "whsec_…",
        },
      },
    ],
  },
];

export function businessProduct(slug: string): BusinessProductDoc | undefined {
  return BUSINESS_PRODUCTS.find((product) => product.slug === slug);
}

/** Flat OpenAPI-style JSON catalog of every documented endpoint. */
export function businessEndpointsJson() {
  return {
    baseUrl: "https://api.sawamoney.com",
    products: BUSINESS_PRODUCTS.map((product) => ({
      slug: product.slug,
      title: product.title,
      summary: product.summary,
      endpoints: product.endpoints.map((endpoint) => ({
        method: endpoint.method,
        path: endpoint.path,
        auth: endpoint.auth,
        purpose: endpoint.purpose,
        request: endpoint.request,
        response: endpoint.response,
      })),
    })),
  };
}
