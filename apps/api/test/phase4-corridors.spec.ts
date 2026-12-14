import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ASSETS,
  CRYPTO_ASSETS,
  CRYPTO_CONVERT_PAIRS,
  CORRIDOR_FLAG,
  EXPANSION_CONVERT_PAIRS,
  EXPANSION_COUNTRIES,
  EXPANSION_HOME_FIAT,
  isWorldE164,
  FEATURE_FLAGS_DEFAULT_OFF,
  LAUNCH_COUNTRIES,
  isExpansionCountry,
  isFeatureFlagDefaultOff,
  isLaunchCountry,
} from "@bitajo/shared";
import { createExpansionCorridorAdapter } from "@bitajo/partners";
import { scoreFraudStub } from "../src/domain/fraud";
import {
  parseTraceparent,
  resetMetricsForTests,
  incr,
  snapshotMetrics,
} from "../src/common/observability/observability";

describe("Phase 4 — corridor flags default off", () => {
  it("keeps NG+GH as launch markets", () => {
    assert.deepEqual([...LAUNCH_COUNTRIES], ["NG", "GH"]);
    assert.equal(isLaunchCountry("NG"), true);
    assert.equal(isLaunchCountry("KE"), false);
  });

  it("lists expansion countries KES/ZAR/UGX/RWF homes", () => {
    assert.deepEqual([...EXPANSION_COUNTRIES], ["KE", "ZA", "UG", "RW"]);
    assert.equal(EXPANSION_HOME_FIAT.KE, "KES");
    assert.equal(EXPANSION_HOME_FIAT.ZA, "ZAR");
    assert.equal(EXPANSION_HOME_FIAT.UG, "UGX");
    assert.equal(EXPANSION_HOME_FIAT.RW, "RWF");
  });

  it("marks corridor.* and expansion rails as default-off", () => {
    for (const c of EXPANSION_COUNTRIES) {
      assert.equal(isFeatureFlagDefaultOff(CORRIDOR_FLAG[c]), true);
    }
    assert.ok(FEATURE_FLAGS_DEFAULT_OFF.includes("deposits.kes"));
    assert.ok(FEATURE_FLAGS_DEFAULT_OFF.includes("payouts.zar"));
    assert.ok(FEATURE_FLAGS_DEFAULT_OFF.includes("fraud.advanced"));
    // Live rails must NOT be default-off
    assert.equal(isFeatureFlagDefaultOff("deposits.ngn"), false);
    assert.equal(isFeatureFlagDefaultOff("payouts.ghs"), false);
  });

  it("rejects expansion countries as launch signup targets", () => {
    assert.equal(isExpansionCountry("KE"), true);
    assert.equal(isLaunchCountry("KE"), false);
  });

  it("accepts world E.164 phones and rejects local-only numbers", () => {
    assert.equal(isWorldE164("+14155552671"), true);
    assert.equal(isWorldE164("+2348012345678"), true);
    assert.equal(isWorldE164("+233201234567"), true);
    assert.equal(isWorldE164("08012345678"), false);
    assert.equal(isWorldE164("+0123"), false);
  });

  it("lists ETH as a ledger crypto asset and convert pair", () => {
    assert.ok((CRYPTO_ASSETS as readonly string[]).includes("ETH"));
    assert.ok((ASSETS as readonly string[]).includes("ETH"));
    assert.ok((CRYPTO_CONVERT_PAIRS as readonly string[]).includes("ETH/NGN"));
    assert.ok((ASSETS as readonly string[]).includes("KES"));
    assert.ok((EXPANSION_CONVERT_PAIRS as readonly string[]).includes("ETH/KES"));
  });
});

describe("Phase 4 — expansion adapter scaffold", () => {
  it("issues mock VA for each expansion corridor", async () => {
    for (const c of EXPANSION_COUNTRIES) {
      const adapter = createExpansionCorridorAdapter(c);
      const va = await adapter.createVirtualAccount({
        userId: "u1",
        countryCode: c,
        assetCode: EXPANSION_HOME_FIAT[c],
        accountName: "Test",
      });
      assert.equal(va.currency, EXPANSION_HOME_FIAT[c]);
      assert.ok(va.accountNumber.length > 0);
    }
  });
});

describe("Phase 4 — fraud stub + observability", () => {
  it("allows when fraud.advanced is off", () => {
    const d = scoreFraudStub(
      { userId: "u", action: "payout", amountMinor: 1_000_000_00n },
      false,
    );
    assert.equal(d.disposition, "allow");
    assert.equal(d.advanced, false);
  });

  it("can review/block when advanced on", () => {
    const d = scoreFraudStub(
      {
        userId: "u",
        action: "payout",
        amountMinor: 600_000_00n,
        ipCountry: "US",
        userCountry: "NG",
      },
      true,
    );
    assert.ok(d.score >= 40);
    assert.ok(["review", "block"].includes(d.disposition));
    assert.equal(d.advanced, true);
  });

  it("records metrics snapshots", () => {
    resetMetricsForTests();
    incr("corridor.flag_check", { country: "KE", enabled: "false" });
    const snap = snapshotMetrics();
    assert.ok(Object.keys(snap.counters).some((k) => k.startsWith("corridor.flag_check")));
  });

  it("parses W3C traceparent stub", () => {
    const parsed = parseTraceparent("00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01");
    assert.ok(parsed);
    assert.equal(parsed!.traceId, "0af7651916cd43dd8448eb211c80319c");
  });
});
