import assert from "node:assert/strict";
import { describe, it, beforeEach, afterEach } from "node:test";
import {
  createBillerAdapter,
  createCardProgramAdapter,
  createCustodianAdapter,
  createExpansionCorridorAdapter,
  createCryptoQuoteAdapter,
  createFiatAdapter,
  createFxRateAdapter,
  createGiftCardProcessor,
  createKycVendorAdapter,
  createUsdRailAdapter,
  mapPaystackWebhookPayload,
  MockGiftCardProcessor,
  MockCardProgramAdapter,
  MockCryptoQuoteAdapter,
  MockCustodianAdapter,
  MockFxRateAdapter,
  MockKycVendorAdapter,
  mapUsdWebhookPayload,
  resetCardProgramAdapterForTests,
  resolvePartnerMode,
} from "../src/index.js";

describe("partner adapter selection", () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of [
      "PARTNERS_MODE",
      "GIFTCARD_ADAPTER_MODE",
      "CARD_ADAPTER_MODE",
      "USD_ADAPTER_MODE",
      "BILLER_ADAPTER_MODE",
      "EXPANSION_ADAPTER_MODE",
      "FX_ADAPTER_MODE",
      "KYC_ADAPTER_MODE",
      "FIAT_ADAPTER_MODE",
      "CUSTODIAN_ADAPTER_MODE",
      "FX_PROVIDER",
      "RELOADLY_CLIENT_ID",
      "RELOADLY_CLIENT_SECRET",
      "CARDTONIC_API_KEY",
      "LITHIC_API_KEY",
      "USD_RAIL_BASE_URL",
      "USD_RAIL_API_KEY",
      "BILLER_BASE_URL",
      "BILLER_API_KEY",
      "BILLER_PROVIDER",
      "FLUTTERWAVE_SECRET_KEY",
      "USD_PROVIDER",
      "INCREASE_API_KEY",
      "CRYPTO_QUOTE_ADAPTER_MODE",
      "EXPANSION_PROVIDER",
      "EXPANSION_BASE_URL",
      "EXPANSION_API_KEY",
      "FX_BASE_URL",
      "FX_API_KEY",
      "YOUVERIFY_API_KEY",
      "PAYSTACK_SECRET_KEY",
      "FIREBLOCKS_API_KEY",
      "FIREBLOCKS_SECRET_KEY",
      "CUSTODIAN_BASE_URL",
      "CUSTODIAN_API_KEY",
    ]) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
    resetCardProgramAdapterForTests();
  });

  afterEach(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    resetCardProgramAdapterForTests();
  });

  it("defaults gift-card + card factories to live and fail-closes without keys", () => {
    assert.equal(resolvePartnerMode(), "live");
    assert.throws(() => createGiftCardProcessor(), /RELOADLY_CLIENT_ID/);
    assert.throws(() => createCardProgramAdapter(), /LITHIC_API_KEY/);
  });

  it("explicit PARTNERS_MODE=mock still selects mock gift-card + card factories", () => {
    process.env.PARTNERS_MODE = "mock";
    resetCardProgramAdapterForTests();
    const gc = createGiftCardProcessor();
    const cards = createCardProgramAdapter();
    assert.ok(gc instanceof MockGiftCardProcessor);
    assert.ok(cards instanceof MockCardProgramAdapter);
    assert.equal(gc.provider, "mock-giftcards");
    assert.equal(cards.provider, "mock-card-program");
  });

  it("live gift-card without Reloadly secrets fail-closes at construct", () => {
    process.env.GIFTCARD_ADAPTER_MODE = "live";
    assert.throws(() => createGiftCardProcessor("live"), /RELOADLY_CLIENT_ID/);
  });

  it("live gift-card without Cardtonic key fail-closes after Reloadly keys", () => {
    process.env.RELOADLY_CLIENT_ID = "id";
    process.env.RELOADLY_CLIENT_SECRET = "secret";
    assert.throws(() => createGiftCardProcessor("live"), /CARDTONIC_API_KEY/);
  });

  it("live KYC without Youverify key fail-closes at construct", () => {
    process.env.KYC_ADAPTER_MODE = "live";
    assert.throws(() => createKycVendorAdapter("live"), /YOUVERIFY_API_KEY/);
  });

  it("defaults KYC factory to live and fail-closes without Youverify key", () => {
    assert.throws(() => createKycVendorAdapter(), /YOUVERIFY_API_KEY/);
  });

  it("explicit mock KYC factory stays available for tests", () => {
    const kyc = createKycVendorAdapter("mock");
    assert.ok(kyc instanceof MockKycVendorAdapter);
  });

  it("default fiat/custodian/USD/biller factories fail-close without keys", () => {
    assert.throws(() => createFiatAdapter("NG"), /PAYSTACK_SECRET_KEY/);
    assert.throws(
      () => createCustodianAdapter(),
      /FIREBLOCKS_API_KEY|CUSTODIAN_BASE_URL/,
    );
    assert.throws(() => createUsdRailAdapter(), /USD_RAIL_BASE_URL|INCREASE_API_KEY/);
    assert.throws(() => createBillerAdapter(), /FLUTTERWAVE_SECRET_KEY/);
  });

  it("live fiat without Paystack key fail-closes at construct", () => {
    assert.throws(() => createFiatAdapter("NG", "live"), /PAYSTACK_SECRET_KEY/);
  });

  it("live custodian without Fireblocks or gateway secrets fail-closes", () => {
    assert.throws(
      () => createCustodianAdapter("live"),
      /FIREBLOCKS_API_KEY|CUSTODIAN_BASE_URL/,
    );
  });

  it("live FX defaults to Open Exchange Rates and needs FX_API_KEY", () => {
    process.env.FX_ADAPTER_MODE = "live";
    assert.throws(() => createFxRateAdapter("live"), /FX_API_KEY/);
  });

  it("maps Paystack charge.success payload", () => {
    const mapped = mapPaystackWebhookPayload({
      event: "charge.success",
      data: {
        id: 991,
        amount: 50000,
        metadata: { user_id: "user-1" },
        dedicated_account: { account_number: "1234567890" },
      },
    });
    assert.equal(mapped.providerEventId, "991");
    assert.equal(mapped.userId, "user-1");
    assert.equal(mapped.amountMinor, 50000n);
    assert.equal(mapped.creditDeposit, true);
    assert.equal(mapped.accountNumber, "1234567890");
  });

  it("live card without Lithic secret fail-closes at construct", () => {
    process.env.CARD_ADAPTER_MODE = "live";
    assert.throws(() => createCardProgramAdapter("live"), /LITHIC_API_KEY/);
  });

  it("live USD rail without keys fail-closes at construct", () => {
    process.env.USD_ADAPTER_MODE = "live";
    assert.throws(() => createUsdRailAdapter("live"), /USD_RAIL_BASE_URL/);
  });

  it("live biller defaults to Flutterwave and fail-closes without secret", () => {
    process.env.BILLER_ADAPTER_MODE = "live";
    assert.throws(() => createBillerAdapter("live"), /FLUTTERWAVE_SECRET_KEY/);
  });

  it("live generic HTTP biller without keys fail-closes at construct", () => {
    process.env.BILLER_ADAPTER_MODE = "live";
    process.env.BILLER_PROVIDER = "http";
    assert.throws(() => createBillerAdapter("live"), /BILLER_BASE_URL/);
  });

  it("defaults FX factory to live and fail-closes without FX_API_KEY", () => {
    assert.throws(() => createFxRateAdapter(), /FX_API_KEY/);
  });

  it("explicit mock FX factory still returns positive rates", async () => {
    const fx = createFxRateAdapter("mock");
    assert.ok(fx instanceof MockFxRateAdapter);
    const q = await fx.getRate("GHS/NGN");
    assert.ok(q.rateScaled > 0n);
  });

  it("live generic HTTP FX without keys fail-closes at construct", () => {
    process.env.FX_ADAPTER_MODE = "live";
    process.env.FX_PROVIDER = "http";
    assert.throws(() => createFxRateAdapter("live"), /FX_BASE_URL/);
  });

  it("live expansion corridor without keys fail-closes at construct", () => {
    process.env.EXPANSION_ADAPTER_MODE = "live";
    assert.throws(
      () => createExpansionCorridorAdapter("KE", "live"),
      /EXPANSION_BASE_URL/,
    );
  });

  it("live USD Increase fail-closes without key when selected", () => {
    process.env.USD_ADAPTER_MODE = "live";
    process.env.USD_PROVIDER = "increase";
    assert.throws(() => createUsdRailAdapter("live"), /INCREASE_API_KEY/);
  });

  it("defaults crypto quote factory to live CoinGecko (no mock table)", () => {
    const quotes = createCryptoQuoteAdapter();
    assert.equal(quotes.provider, "coingecko");
  });

  it("explicit mock crypto quote factory still prices ETH", async () => {
    const quotes = createCryptoQuoteAdapter("mock");
    assert.ok(quotes instanceof MockCryptoQuoteAdapter);
    const q = await quotes.getRate("ETH/NGN");
    assert.ok(q.rateScaled > 0n);
  });

  it("maps USD inbound webhook payloads", () => {
    const mapped = mapUsdWebhookPayload({
      id: "inc-1",
      type: "inbound_ach_transfer",
      data: { amount: 10000, account_number: "000123", metadata: { user_id: "u1" } },
    });
    assert.equal(mapped.providerEventId, "inc-1");
    assert.equal(mapped.userId, "u1");
    assert.equal(mapped.amountMinor, 10000n);
    assert.equal(mapped.creditDeposit, true);
    assert.equal(mapped.accountNumber, "000123");
  });

  it("live expansion Flutterwave fail-closes without secret", () => {
    process.env.EXPANSION_ADAPTER_MODE = "live";
    process.env.EXPANSION_PROVIDER = "flutterwave";
    assert.throws(
      () => createExpansionCorridorAdapter("KE", "live"),
      /FLUTTERWAVE_SECRET_KEY/,
    );
  });
});

describe("mock gift-card catalog + purchase", () => {
  it("lists catalog and purchases a known product", async () => {
    const gc = new MockGiftCardProcessor();
    const catalog = await gc.listCatalog();
    assert.ok(catalog.length >= 1);
    const product = catalog[0]!;
    const buy = await gc.purchase({
      userId: "user-1",
      productId: product.productId,
      quantity: 1,
      unitPrice: product.fixedDenominations?.[0] ?? product.minAmount ?? 25,
      countryCode: "NG",
      idempotencyKey: "idem-buy-1",
    });
    assert.equal(buy.supported, true);
    assert.equal(buy.status, "completed");
    assert.equal(buy.provider, "mock-giftcards");
  });

  it("buyStub maps brand to a catalog purchase", async () => {
    const gc = new MockGiftCardProcessor();
    const res = await gc.buyStub({
      userId: "user-1",
      brand: "Amazon",
      faceValueMinor: 2500n,
      countryCode: "GH",
      idempotencyKey: "idem-stub-1",
    });
    assert.equal(res.supported, true);
    if (res.supported) {
      assert.equal(res.status, "completed");
    }
  });

  it("sell path still auto-approves clean codes", async () => {
    const gc = new MockGiftCardProcessor();
    const sell = await gc.submitSell({
      userId: "user-1",
      brand: "Amazon",
      faceValueMinor: 5000n,
      currency: "USD",
      countryCode: "NG",
      codeOrImageRef: "AMZN-CLEAN-CODE-99",
      idempotencyKey: "idem-sell-1",
    });
    assert.equal(sell.fraudDecision, "auto_approve");
    assert.ok(sell.settlementMinor > 0n);
  });
});

describe("mock card program issue/freeze/top-up/controls", () => {
  it("issues, freezes, tops up, and sets controls", async () => {
    const cards = new MockCardProgramAdapter();
    const issued = await cards.issueCard({
      userId: "user-abc123",
      countryCode: "NG",
      currency: "USD",
      displayName: "Sawa USD",
      dailyLimitMinor: 500_00n,
      monthlyLimitMinor: 5_000_00n,
    });
    assert.equal(issued.status, "active");
    assert.equal(issued.last4.length, 4);

    const frozen = await cards.freezeCard({
      providerCardId: issued.providerCardId,
      freeze: true,
    });
    assert.equal(frozen.status, "frozen");

    await cards.freezeCard({
      providerCardId: issued.providerCardId,
      freeze: false,
    });

    const top = await cards.topUp({
      providerCardId: issued.providerCardId,
      amountMinor: 100_00n,
      idempotencyKey: "top-1",
    });
    assert.equal(top.status, "posted");
    assert.equal(top.balanceMinor, 100_00n);

    const controls = await cards.setSpendControls({
      providerCardId: issued.providerCardId,
      dailyLimitMinor: 200_00n,
      mccBlocks: ["7995", "5816"],
      onlineEnabled: true,
      atmEnabled: false,
    });
    assert.equal(controls.dailyLimitMinor, 200_00n);
    assert.deepEqual(controls.mccBlocks, ["7995", "5816"]);
  });

  it("mock custodian returns network-shaped deposit addresses", async () => {
    const custodian = new MockCustodianAdapter();
    const tron = await custodian.createDepositAddress({
      userId: "usr_docs",
      assetCode: "USDT",
      network: "TRC20",
    });
    const eth = await custodian.createDepositAddress({
      userId: "usr_docs",
      assetCode: "USDT",
      network: "ethereum",
    });
    const btc = await custodian.createDepositAddress({
      userId: "usr_docs",
      assetCode: "BTC",
      network: "bitcoin",
    });
    assert.equal(tron.address.startsWith("T"), true);
    assert.equal(tron.address.length, 34);
    assert.equal(eth.address.startsWith("0x"), true);
    assert.equal(btc.address.startsWith("bc1"), true);
  });
});
