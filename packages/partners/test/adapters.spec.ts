import assert from "node:assert/strict";
import { describe, it, beforeEach, afterEach } from "node:test";
import {
  createBillerAdapter,
  createCardProgramAdapter,
  createExpansionCorridorAdapter,
  createFxRateAdapter,
  createGiftCardProcessor,
  createUsdRailAdapter,
  MockGiftCardProcessor,
  MockCardProgramAdapter,
  MockFxRateAdapter,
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
      "RELOADLY_CLIENT_ID",
      "RELOADLY_CLIENT_SECRET",
      "LITHIC_API_KEY",
      "USD_RAIL_BASE_URL",
      "USD_RAIL_API_KEY",
      "BILLER_BASE_URL",
      "BILLER_API_KEY",
      "EXPANSION_BASE_URL",
      "EXPANSION_API_KEY",
      "FX_BASE_URL",
      "FX_API_KEY",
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

  it("defaults gift-card + card factories to mock", () => {
    assert.equal(resolvePartnerMode(), "mock");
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

  it("live card without Lithic secret fail-closes at construct", () => {
    process.env.CARD_ADAPTER_MODE = "live";
    assert.throws(() => createCardProgramAdapter("live"), /LITHIC_API_KEY/);
  });

  it("live USD rail without keys fail-closes at construct", () => {
    process.env.USD_ADAPTER_MODE = "live";
    assert.throws(() => createUsdRailAdapter("live"), /USD_RAIL_BASE_URL/);
  });

  it("live biller without keys fail-closes at construct", () => {
    process.env.BILLER_ADAPTER_MODE = "live";
    assert.throws(() => createBillerAdapter("live"), /BILLER_BASE_URL/);
  });

  it("defaults FX factory to mock", async () => {
    const fx = createFxRateAdapter();
    assert.ok(fx instanceof MockFxRateAdapter);
    const q = await fx.getRate("GHS/NGN");
    assert.ok(q.rateScaled > 0n);
  });

  it("live FX without keys fail-closes at construct", () => {
    process.env.FX_ADAPTER_MODE = "live";
    assert.throws(() => createFxRateAdapter("live"), /FX_BASE_URL/);
  });

  it("live expansion corridor without keys fail-closes at construct", () => {
    process.env.EXPANSION_ADAPTER_MODE = "live";
    assert.throws(
      () => createExpansionCorridorAdapter("KE", "live"),
      /EXPANSION_BASE_URL/,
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
      displayName: "Bitajo USD",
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
});
