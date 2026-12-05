import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BadRequestException } from "@nestjs/common";
import { LedgerService } from "../src/ledger/ledger.service";

describe("LedgerService.assertBalanced", () => {
  it("accepts a balanced two-leg journal", () => {
    assert.doesNotThrow(() =>
      LedgerService.assertBalanced([
        { amountMinor: 100_00n },
        { amountMinor: -100_00n },
      ]),
    );
  });

  it("accepts multi-leg balanced journals", () => {
    assert.doesNotThrow(() =>
      LedgerService.assertBalanced([
        { amountMinor: 10_000n },
        { amountMinor: -9_500n },
        { amountMinor: -500n },
      ]),
    );
  });

  it("rejects unbalanced journals", () => {
    assert.throws(
      () =>
        LedgerService.assertBalanced([
          { amountMinor: 100n },
          { amountMinor: -50n },
        ]),
      BadRequestException,
    );
  });

  it("rejects single-line journals", () => {
    assert.throws(
      () => LedgerService.assertBalanced([{ amountMinor: 0n }]),
      BadRequestException,
    );
  });

  it("handles large BTC satoshi amounts without float", () => {
    const sats = 21_000_000n * 100_000_000n;
    assert.doesNotThrow(() =>
      LedgerService.assertBalanced([
        { amountMinor: sats },
        { amountMinor: -sats },
      ]),
    );
  });
});
