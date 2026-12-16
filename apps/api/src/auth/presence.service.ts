import { BadRequestException, Injectable } from "@nestjs/common";
import { createHmac, timingSafeEqual } from "node:crypto";

export type PresenceMethod = "face" | "voice";

/**
 * Short-lived presence attestation for high-risk money moves.
 * Clients attest face (liveness/biometrics) or voice before PIN.
 */
@Injectable()
export class PresenceService {
  issue(input: {
    userId: string;
    method: PresenceMethod;
    deviceFingerprint: string;
  }) {
    if (!["face", "voice"].includes(input.method)) {
      throw new BadRequestException("presence method must be face or voice");
    }
    if (input.deviceFingerprint.trim().length < 8) {
      throw new BadRequestException("device fingerprint required");
    }
    const expiresAt = Date.now() + 2 * 60 * 1000;
    const payload = `${input.userId}|${input.method}|${input.deviceFingerprint.trim()}|${expiresAt}`;
    const sig = this.sign(payload);
    return {
      presenceToken: `${Buffer.from(payload).toString("base64url")}.${sig}`,
      method: input.method,
      expiresAt: new Date(expiresAt).toISOString(),
      ttlSeconds: 120,
    };
  }

  assertValid(input: {
    userId: string;
    presenceToken?: string;
    deviceFingerprint?: string;
  }) {
    if (!input.presenceToken?.trim()) {
      throw new BadRequestException(
        "Face or voice confirmation required before this transfer",
      );
    }
    const [body, sig] = input.presenceToken.trim().split(".");
    if (!body || !sig) throw new BadRequestException("Invalid presence token");
    let payload: string;
    try {
      payload = Buffer.from(body, "base64url").toString("utf8");
    } catch {
      throw new BadRequestException("Invalid presence token");
    }
    const expected = this.sign(payload);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new BadRequestException("Invalid presence token");
    }
    const [userId, method, fingerprint, expStr] = payload.split("|");
    if (userId !== input.userId) {
      throw new BadRequestException("Presence token user mismatch");
    }
    if (method !== "face" && method !== "voice") {
      throw new BadRequestException("Invalid presence method");
    }
    if (Number(expStr) < Date.now()) {
      throw new BadRequestException("Presence expired — confirm face or voice again");
    }
    if (
      input.deviceFingerprint &&
      fingerprint !== input.deviceFingerprint.trim()
    ) {
      throw new BadRequestException("Presence device mismatch");
    }
    return { method: method as PresenceMethod };
  }

  private sign(payload: string) {
    return createHmac(
      "sha256",
      process.env.JWT_ACCESS_SECRET ?? "dev-presence-secret",
    )
      .update(payload)
      .digest("hex");
  }
}
