import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  runMockScreening,
  screeningCleared,
} from "../src/domain/screening";
import {
  isStaffRole,
  parseStaffKeyMap,
  resolveRoleFromOpsKey,
  roleAtLeast,
} from "../src/ops/ops-roles";
import {
  incr,
  observe,
  otelEnabled,
  resetMetricsForTests,
  snapshotMetrics,
  startSpan,
} from "../src/common/observability/observability";

describe("CRY-21 — mock sanctions/PEP screening", () => {
  it("clears clean subjects", () => {
    const matches = runMockScreening({
      email: "user@example.com",
      phone: "+233200000000",
    });
    assert.equal(screeningCleared(matches), true);
    assert.equal(matches.length, 0);
  });

  it("flags OFAC token hits as block", () => {
    const matches = runMockScreening({
      email: "sanction.demo@example.com",
      phone: "+2348000000000",
    });
    assert.equal(screeningCleared(matches), false);
    assert.ok(matches.some((m) => m.listName === "MOCK_OFAC" && m.severity === "block"));
  });

  it("flags PEP token hits as review", () => {
    const matches = runMockScreening({
      email: "pep-minister@example.com",
      phone: "+233200000001",
    });
    assert.ok(matches.some((m) => m.listName === "MOCK_PEP" && m.severity === "review"));
  });
});

describe("CRY-21 — ops RBAC helpers", () => {
  it("ranks roles hierarchically", () => {
    assert.equal(roleAtLeast("ADMIN", "VIEWER"), true);
    assert.equal(roleAtLeast("VIEWER", "ANALYST"), false);
    assert.equal(roleAtLeast("ANALYST", "ANALYST"), true);
    assert.equal(isStaffRole("ADMIN"), true);
    assert.equal(isStaffRole("NOPE"), false);
  });

  it("parses OPS_STAFF_KEYS and resolves roles", () => {
    const prevKeys = process.env.OPS_STAFF_KEYS;
    const prevLegacy = process.env.OPS_API_KEY;
    process.env.OPS_STAFF_KEYS = "ADMIN:adm-secret,ANALYST:an-secret";
    process.env.OPS_API_KEY = "legacy-admin";
    try {
      const map = parseStaffKeyMap();
      assert.equal(map.get("ADMIN"), "adm-secret");
      assert.equal(resolveRoleFromOpsKey("an-secret"), "ANALYST");
      assert.equal(resolveRoleFromOpsKey("legacy-admin"), "ADMIN");
      assert.equal(resolveRoleFromOpsKey("wrong"), null);
    } finally {
      if (prevKeys === undefined) delete process.env.OPS_STAFF_KEYS;
      else process.env.OPS_STAFF_KEYS = prevKeys;
      if (prevLegacy === undefined) delete process.env.OPS_API_KEY;
      else process.env.OPS_API_KEY = prevLegacy;
    }
  });
});

describe("CRY-21 — observability export flag", () => {
  it("keeps in-process metrics and reports otelExport", () => {
    resetMetricsForTests();
    incr("fraud.score", { path: "test" });
    observe("http.request", 12, { span: "test" });
    const span = startSpan("unit-test");
    span.end({ ok: true });
    const snap = snapshotMetrics();
    assert.ok(Object.keys(snap.counters).length >= 1);
    assert.equal(typeof snap.otelExport, "boolean");
    assert.ok(["sdk", "lightweight", "off"].includes(snap.otelMode));
    if (snap.otelMode === "off") assert.equal(snap.otelExport, otelEnabled());
  });
});
