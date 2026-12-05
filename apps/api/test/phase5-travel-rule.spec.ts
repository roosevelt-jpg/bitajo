import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  TRAVEL_RULE_USD_THRESHOLD_MINOR,
  buildTravelRuleMessage,
  isTravelRuleRequired,
} from "../src/domain/travel-rule";
import { isFeatureFlagDefaultOff } from "@bitajo/shared";

describe("Phase 5 — Travel Rule stubs", () => {
  it("uses $1000 USD threshold", () => {
    assert.equal(TRAVEL_RULE_USD_THRESHOLD_MINOR, 100_000n);
    assert.equal(isTravelRuleRequired(99_999n), false);
    assert.equal(isTravelRuleRequired(100_000n), true);
  });

  it("drafts only when travel.rule flag off", () => {
    const msg = buildTravelRuleMessage(
      {
        transferId: "t1",
        assetCode: "USDT",
        amountMinor: 2_000_000_000n,
        amountUsdMinor: 200_000n,
        originator: { name: "A", accountRef: "a1" },
        beneficiary: { name: "B", accountRef: "b1" },
      },
      false,
    );
    assert.equal(msg.status, "draft");
  });

  it("queues when enabled and above threshold", () => {
    const msg = buildTravelRuleMessage(
      {
        transferId: "t2",
        assetCode: "BTC",
        amountMinor: 10_000_000n,
        amountUsdMinor: 150_000n,
        originator: { name: "A", accountRef: "a1" },
        beneficiary: { name: "B", accountRef: "b1" },
      },
      true,
    );
    assert.equal(msg.status, "queued");
    assert.equal(msg.protocol, "IVMS101-stub");
  });

  it("marks not_required below threshold when enabled", () => {
    const msg = buildTravelRuleMessage(
      {
        transferId: "t3",
        assetCode: "USDC",
        amountMinor: 50_000_000n,
        amountUsdMinor: 50_00n,
        originator: { name: "A", accountRef: "a1" },
        beneficiary: { name: "B", accountRef: "b1" },
      },
      true,
    );
    assert.equal(msg.status, "not_required");
  });

  it("keeps travel.rule default-off and ops.console default-on", () => {
    assert.equal(isFeatureFlagDefaultOff("travel.rule"), true);
    assert.equal(isFeatureFlagDefaultOff("ops.console"), false);
  });
});
