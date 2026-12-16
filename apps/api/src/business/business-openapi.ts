/** Compact OpenAPI 3 document for merchant integrations (JSON fields). */
export function businessOpenApiDocument() {
  return {
    openapi: "3.0.3",
    info: {
      title: "Sawa Business API",
      version: "1.0.0",
      description:
        "Merchant APIs for payouts, wallets, cards, ramp, bills, checkout, and plugins.",
    },
    servers: [{ url: "https://api.sawamoney.com" }],
    paths: {
      "/v1/business/sandbox/payouts": {
        post: {
          summary: "Sandbox payout",
          security: [{ ApiKeyAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: [
                    "amountMinor",
                    "bankCode",
                    "accountNumber",
                    "accountName",
                    "idempotencyKey",
                  ],
                  properties: {
                    amountMinor: { type: "string", example: "100000" },
                    bankCode: { type: "string", example: "058" },
                    accountNumber: { type: "string", example: "0123456789" },
                    accountName: { type: "string", example: "Ada Okafor" },
                    idempotencyKey: { type: "string", example: "payout-1001" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Payout created",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      payout: {
                        type: "object",
                        properties: {
                          id: { type: "string" },
                          status: { type: "string" },
                          amountMinor: { type: "string" },
                          assetCode: { type: "string" },
                          providerRef: { type: "string" },
                        },
                      },
                      duplicate: { type: "boolean" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/v1/business/sandbox/wallet": {
        get: {
          summary: "Sandbox wallet balances",
          security: [{ ApiKeyAuth: [] }],
          responses: {
            "200": {
              description: "Balances",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      organizationId: { type: "string" },
                      sandbox: { type: "boolean" },
                      wallets: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            assetCode: { type: "string" },
                            availableMinor: { type: "string" },
                            heldMinor: { type: "string" },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/v1/business/sandbox/cards": {
        get: {
          summary: "Sandbox cards",
          security: [{ ApiKeyAuth: [] }],
          responses: { "200": { description: "Card list" } },
        },
      },
      "/v1/business/sandbox/bills/catalog": {
        get: {
          summary: "Sandbox bills catalog",
          security: [{ ApiKeyAuth: [] }],
          responses: { "200": { description: "Billers" } },
        },
      },
      "/v1/business/sandbox/crypto/quote": {
        post: {
          summary: "Sandbox crypto quote",
          security: [{ ApiKeyAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["pair", "side", "amountMinor"],
                  properties: {
                    pair: { type: "string", example: "USDT_GHS" },
                    side: { type: "string", enum: ["buy", "sell"] },
                    amountMinor: { type: "string", example: "100000000" },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Quote" } },
        },
      },
      "/v1/business/sandbox/checkout/sessions": {
        post: {
          summary: "Create checkout session (API key)",
          security: [{ ApiKeyAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["assetCode", "amountMinor", "idempotencyKey"],
                  properties: {
                    assetCode: {
                      type: "string",
                      enum: ["NGN", "GHS", "USD", "USDT", "USDC"],
                    },
                    amountMinor: { type: "string", example: "2500" },
                    description: { type: "string" },
                    successUrl: { type: "string" },
                    cancelUrl: { type: "string" },
                    idempotencyKey: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Session",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      session: { type: "object" },
                      widgetUrl: { type: "string" },
                      duplicate: { type: "boolean" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/v1/checkout/sessions/{sessionId}": {
        get: {
          summary: "Read checkout session (public)",
          parameters: [
            {
              name: "sessionId",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          responses: { "200": { description: "Session" } },
        },
      },
      "/v1/checkout/embed.js": {
        get: {
          summary: "Checkout embed script",
          responses: {
            "200": {
              description: "JavaScript",
              content: { "application/javascript": { schema: { type: "string" } } },
            },
          },
        },
      },
      "/v1/checkout/pay": {
        post: {
          summary: "Pay checkout session",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["sessionId", "payerUserId"],
                  properties: {
                    sessionId: { type: "string" },
                    payerUserId: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Paid session" } },
        },
      },
    },
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: "http",
          scheme: "bearer",
          description: "Merchant API key from the Sawa portal (bj_test_… / bj_live_…)",
        },
      },
    },
  };
}
