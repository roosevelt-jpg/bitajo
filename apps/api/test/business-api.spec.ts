import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BUSINESS_ORG_COUNTRIES,
  BUSINESS_SANDBOX_EVENTS,
  businessCountryHomeFiat,
  hashBusinessApiKey,
  isBusinessOrgCountry,
  parseBusinessApiKey,
} from "../src/domain/business-api";

describe("Business API contracts", () => {
  it("accepts launch + expansion org countries", () => {
    assert.deepEqual([...BUSINESS_ORG_COUNTRIES], ["NG", "GH", "KE", "ZA", "UG", "RW"]);
    assert.equal(isBusinessOrgCountry("NG"), true);
    assert.equal(isBusinessOrgCountry("KE"), true);
    assert.equal(isBusinessOrgCountry("US"), false);
  });

  it("maps home fiat per org country", () => {
    assert.equal(businessCountryHomeFiat("NG"), "NGN");
    assert.equal(businessCountryHomeFiat("GH"), "GHS");
    assert.equal(businessCountryHomeFiat("KE"), "KES");
    assert.equal(businessCountryHomeFiat("ZA"), "ZAR");
    assert.equal(businessCountryHomeFiat("UG"), "UGX");
    assert.equal(businessCountryHomeFiat("RW"), "RWF");
  });

  it("parses bj_test_ / bj_live_ API keys", () => {
    const ok = parseBusinessApiKey(`bj_test_${"a".repeat(48)}`);
    assert.equal(ok.ok, true);
    assert.equal(ok.sandbox, true);
    assert.equal(ok.prefix.startsWith("bj_test_"), true);

    const live = parseBusinessApiKey(`bj_live_${"b".repeat(48)}`);
    assert.equal(live.ok, true);
    assert.equal(live.sandbox, false);

    const bad = parseBusinessApiKey("sk_test_nope");
    assert.equal(bad.ok, false);
  });

  it("hashes API keys stably", () => {
    const a = hashBusinessApiKey("bj_test_demo");
    const b = hashBusinessApiKey("bj_test_demo");
    const c = hashBusinessApiKey("bj_test_other");
    assert.equal(a, b);
    assert.notEqual(a, c);
    assert.equal(a.length, 64);
  });

  it("documents sandbox webhook event names", () => {
    assert.ok(BUSINESS_SANDBOX_EVENTS.includes("payout.settled"));
    assert.ok(BUSINESS_SANDBOX_EVENTS.includes("checkout.paid"));
  });
});
