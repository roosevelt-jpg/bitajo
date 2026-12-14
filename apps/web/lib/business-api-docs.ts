export type ApiEndpoint = {
  method: "GET" | "POST";
  path: string;
  auth: string;
  purpose: string;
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
        purpose: "Create a sandbox payout. Body: amountMinor, bankCode, accountNumber, accountName, idempotencyKey.",
      },
      {
        method: "POST",
        path: "/v1/business/payouts",
        auth: keyAuth,
        purpose: "Create a live payout with a live key. Live payouts also require approved KYB.",
      },
      {
        method: "POST",
        path: "/v1/payments/name-enquiry",
        auth: sessionAuth,
        purpose: "Resolve an account name before a payout.",
      },
      {
        method: "POST",
        path: "/v1/payments/payout",
        auth: sessionAuth,
        purpose: "Start a wallet payout for a signed-in user.",
      },
      {
        method: "GET",
        path: "/v1/payments/history/:userId",
        auth: sessionAuth,
        purpose: "List payout and payment history for a user.",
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
      },
      {
        method: "GET",
        path: "/v1/wallets/:userId",
        auth: sessionAuth,
        purpose: "List wallet balances for a user.",
      },
      {
        method: "POST",
        path: "/v1/wallets/:userId/virtual-account",
        auth: sessionAuth,
        purpose: "Create or return the user's local virtual account.",
      },
      {
        method: "POST",
        path: "/v1/wallets/:userId/cross-hold",
        auth: sessionAuth,
        purpose: "Enable holding both naira and cedi balances.",
      },
      {
        method: "POST",
        path: "/v1/wallets/crypto-address",
        auth: sessionAuth,
        purpose: "Issue a deposit address. Body: userId, assetCode, network.",
      },
      {
        method: "POST",
        path: "/v1/payments/crypto-address",
        auth: sessionAuth,
        purpose: "Issue a crypto address through the payments API.",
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
      },
      {
        method: "POST",
        path: "/v1/cards/issue",
        auth: sessionAuth,
        purpose: "Issue a card. Body: userId and optional displayName.",
      },
      {
        method: "GET",
        path: "/v1/cards/:userId",
        auth: sessionAuth,
        purpose: "List a user's cards.",
      },
      {
        method: "POST",
        path: "/v1/cards/freeze",
        auth: sessionAuth,
        purpose: "Freeze or unfreeze a card. Body: userId, cardId, freeze.",
      },
      {
        method: "POST",
        path: "/v1/cards/top-up",
        auth: sessionAuth,
        purpose: "Top up a card. Body: userId, cardId, amountMinor, pin, idempotencyKey.",
      },
      {
        method: "POST",
        path: "/v1/cards/controls",
        auth: sessionAuth,
        purpose: "Set daily and monthly limits and online or ATM spend.",
      },
      {
        method: "POST",
        path: "/v1/cards/pin",
        auth: sessionAuth,
        purpose: "Set a card PIN block.",
      },
      {
        method: "POST",
        path: "/v1/cards/3ds/create",
        auth: sessionAuth,
        purpose: "Create a 3-D Secure challenge.",
      },
      {
        method: "POST",
        path: "/v1/cards/3ds/resolve",
        auth: sessionAuth,
        purpose: "Approve or decline a 3-D Secure challenge.",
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
        purpose: "Quote a sandbox conversion. Body: pair, side (buy or sell), amountMinor.",
      },
      {
        method: "POST",
        path: "/v1/convert/quote",
        auth: sessionAuth,
        purpose: "Create a quote. Body: userId, pair, side, fromAmountMinor.",
      },
      {
        method: "POST",
        path: "/v1/convert/accept",
        auth: sessionAuth,
        purpose: "Accept a quote. Body: userId, quoteId, and pin when the pair needs it.",
      },
      {
        method: "POST",
        path: "/v1/payments/crypto-withdraw",
        auth: sessionAuth,
        purpose: "Start a crypto withdrawal.",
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
      },
      {
        method: "GET",
        path: "/v1/bills/catalog/:userId",
        auth: sessionAuth,
        purpose: "Read the bill catalog for a user.",
      },
      {
        method: "POST",
        path: "/v1/bills/pay",
        auth: sessionAuth,
        purpose: "Pay a bill. Body: userId, billerId, customerRef, amountMinor, idempotencyKey.",
      },
      {
        method: "GET",
        path: "/v1/bills/history/:userId",
        auth: sessionAuth,
        purpose: "List bill payments for a user.",
      },
    ],
  },
  {
    slug: "checkout",
    title: "Checkout widget",
    summary:
      "Create a checkout session, load the embed script, and pay a session. Session reads and the embed script are public. Creating and paying a session use a signed-in merchant. Live keys stay in the dashboard.",
    endpoints: [
      {
        method: "POST",
        path: "/v1/checkout/sessions",
        auth: sessionAuth,
        purpose: "Create a checkout session. Body includes merchantUserId, assetCode and amountMinor.",
      },
      {
        method: "GET",
        path: "/v1/checkout/sessions/:sessionId",
        auth: "Public. The session id is the capability.",
        purpose: "Read a checkout session for the widget.",
      },
      {
        method: "GET",
        path: "/v1/checkout/embed.js",
        auth: "Public",
        purpose: "Load the embeddable checkout script.",
      },
      {
        method: "POST",
        path: "/v1/checkout/pay",
        auth: sessionAuth,
        purpose: "Pay a checkout session. Body: sessionId and payerUserId.",
      },
    ],
  },
];

export function businessProduct(slug: string): BusinessProductDoc | undefined {
  return BUSINESS_PRODUCTS.find((product) => product.slug === slug);
}
