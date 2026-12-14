import assert from "node:assert/strict";
import { describe, it, beforeEach, afterEach } from "node:test";
import { resolvePartnerMode } from "../src/mode.js";

describe("resolvePartnerMode", () => {
  let saved: string | undefined;

  beforeEach(() => {
    saved = process.env.PARTNERS_MODE;
    delete process.env.PARTNERS_MODE;
  });

  afterEach(() => {
    if (saved === undefined) delete process.env.PARTNERS_MODE;
    else process.env.PARTNERS_MODE = saved;
  });

  it("defaults to live", () => {
    assert.equal(resolvePartnerMode(), "live");
  });

  it("honors PARTNERS_MODE=live", () => {
    process.env.PARTNERS_MODE = "live";
    assert.equal(resolvePartnerMode(), "live");
  });

  it("honors explicit PARTNERS_MODE=mock", () => {
    process.env.PARTNERS_MODE = "mock";
    assert.equal(resolvePartnerMode(), "mock");
  });

  it("per-rail override wins over global mock", () => {
    process.env.PARTNERS_MODE = "mock";
    assert.equal(resolvePartnerMode("live"), "live");
  });

  it("per-rail mock wins over default live", () => {
    assert.equal(resolvePartnerMode("mock"), "mock");
  });

  it("treats unknown as live (fail-closed, no mock fallback)", () => {
    process.env.PARTNERS_MODE = "staging";
    assert.equal(resolvePartnerMode(), "live");
  });
});
