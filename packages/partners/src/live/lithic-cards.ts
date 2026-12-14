import type {
  CardProgramAdapter,
  FreezeCardInput,
  FreezeCardResult,
  IssueVirtualCardInput,
  IssueVirtualCardResult,
  ResolveThreeDsInput,
  SetCardPinInput,
  SetCardPinResult,
  SetSpendControlsInput,
  SpendControlsResult,
  ThreeDsChallengeInput,
  ThreeDsChallengeResult,
  TopUpCardInput,
  TopUpCardResult,
} from "../cards/types.js";
import { PartnerHttpError, partnerFetchJson, requireEnv } from "./http.js";

type LithicCard = {
  token: string;
  last_four?: string;
  exp_month?: string | number;
  exp_year?: string | number;
  state?: string;
  spend_limit?: number;
  spend_limit_duration?: string;
  memo?: string;
  type?: string;
};

/**
 * Lithic virtual-card adapter (issue / freeze / top-up / spend controls).
 * Env: LITHIC_API_KEY (never logged). Optional LITHIC_BASE_URL (sandbox default).
 * Auth: raw API key in Authorization header (no Bearer prefix) per Lithic docs.
 */
export class LithicCardProgramAdapter implements CardProgramAdapter {
  readonly provider = "lithic";
  private readonly apiKey: string;
  private readonly baseUrl: string;
  /** Local 3DS challenge bookkeeping — Lithic 3DS is event-driven at the network */
  private readonly challenges = new Map<
    string,
    { providerCardId: string; status: "pending" | "approved" | "denied" }
  >();
  /** Echo spend-control extras Lithic card object does not store 1:1 */
  private readonly controlExtras = new Map<
    string,
    { mccBlocks: string[]; onlineEnabled: boolean; atmEnabled: boolean }
  >();

  constructor() {
    this.apiKey = requireEnv("LITHIC_API_KEY");
    this.baseUrl = (
      process.env.LITHIC_BASE_URL?.trim() || "https://sandbox.lithic.com"
    ).replace(/\/$/, "");
  }

  private headers(idempotencyKey?: string): Record<string, string> {
    const h: Record<string, string> = {
      Authorization: this.apiKey,
      Accept: "application/json",
      "Content-Type": "application/json",
    };
    if (idempotencyKey) h["Idempotency-Key"] = idempotencyKey;
    return h;
  }

  async issueCard(input: IssueVirtualCardInput): Promise<IssueVirtualCardResult> {
    const monthly = Number(input.monthlyLimitMinor);
    const body = await partnerFetchJson<LithicCard>(`${this.baseUrl}/v1/cards`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        type: "VIRTUAL",
        state: "OPEN",
        memo: input.displayName.slice(0, 100),
        spend_limit: monthly > 0 ? monthly : Number(input.dailyLimitMinor),
        spend_limit_duration: "MONTHLY",
      }),
    });

    this.controlExtras.set(body.token, {
      mccBlocks: ["7995"],
      onlineEnabled: true,
      atmEnabled: false,
    });

    const expMonth = Number(body.exp_month ?? 12);
    const expYear = Number(body.exp_year ?? new Date().getFullYear() + 3);

    return {
      provider: this.provider,
      providerCardId: body.token,
      last4: String(body.last_four ?? "0000").slice(-4),
      // Never persist full PAN — Lithic card token is the handle
      panToken: `lithic_${body.token}`,
      expMonth,
      expYear,
      status: this.mapState(body.state),
    };
  }

  async freezeCard(input: FreezeCardInput): Promise<FreezeCardResult> {
    const body = await partnerFetchJson<LithicCard>(
      `${this.baseUrl}/v1/cards/${input.providerCardId}`,
      {
        method: "PATCH",
        headers: this.headers(),
        body: JSON.stringify({
          state: input.freeze ? "PAUSED" : "OPEN",
        }),
      },
    );
    return {
      providerCardId: input.providerCardId,
      status: this.mapState(body.state ?? (input.freeze ? "PAUSED" : "OPEN")),
    };
  }

  async topUp(input: TopUpCardInput): Promise<TopUpCardResult> {
    const current = await partnerFetchJson<LithicCard>(
      `${this.baseUrl}/v1/cards/${input.providerCardId}`,
      { method: "GET", headers: this.headers() },
    );
    if ((current.state ?? "").toUpperCase() === "PAUSED") {
      return {
        provider: this.provider,
        providerRef: `lithic-topup-fail-${input.idempotencyKey}`,
        status: "failed",
        balanceMinor: BigInt(current.spend_limit ?? 0),
      };
    }
    const nextLimit = Number(current.spend_limit ?? 0) + Number(input.amountMinor);
    const updated = await partnerFetchJson<LithicCard>(
      `${this.baseUrl}/v1/cards/${input.providerCardId}`,
      {
        method: "PATCH",
        headers: this.headers(input.idempotencyKey),
        body: JSON.stringify({
          spend_limit: nextLimit,
          spend_limit_duration: current.spend_limit_duration ?? "MONTHLY",
        }),
      },
    );
    return {
      provider: this.provider,
      providerRef: `lithic-topup-${input.idempotencyKey}`,
      status: "posted",
      balanceMinor: BigInt(updated.spend_limit ?? nextLimit),
    };
  }

  async setSpendControls(input: SetSpendControlsInput): Promise<SpendControlsResult> {
    const extras = this.controlExtras.get(input.providerCardId) ?? {
      mccBlocks: [],
      onlineEnabled: true,
      atmEnabled: false,
    };
    if (input.mccBlocks !== undefined) extras.mccBlocks = input.mccBlocks;
    if (input.onlineEnabled !== undefined) extras.onlineEnabled = input.onlineEnabled;
    if (input.atmEnabled !== undefined) extras.atmEnabled = input.atmEnabled;
    this.controlExtras.set(input.providerCardId, extras);

    const patch: Record<string, unknown> = {};
    if (input.monthlyLimitMinor !== undefined) {
      patch.spend_limit = Number(input.monthlyLimitMinor);
      patch.spend_limit_duration = "MONTHLY";
    } else if (input.dailyLimitMinor !== undefined) {
      patch.spend_limit = Number(input.dailyLimitMinor);
      patch.spend_limit_duration = "TRANSACTION";
    }

    let card: LithicCard = { token: input.providerCardId };
    if (Object.keys(patch).length > 0) {
      card = await partnerFetchJson<LithicCard>(
        `${this.baseUrl}/v1/cards/${input.providerCardId}`,
        {
          method: "PATCH",
          headers: this.headers(),
          body: JSON.stringify(patch),
        },
      );
    } else {
      card = await partnerFetchJson<LithicCard>(
        `${this.baseUrl}/v1/cards/${input.providerCardId}`,
        { method: "GET", headers: this.headers() },
      );
    }

    const limit = BigInt(card.spend_limit ?? 0);
    return {
      providerCardId: input.providerCardId,
      dailyLimitMinor: input.dailyLimitMinor ?? limit,
      monthlyLimitMinor: input.monthlyLimitMinor ?? limit,
      mccBlocks: [...extras.mccBlocks],
      onlineEnabled: extras.onlineEnabled,
      atmEnabled: extras.atmEnabled,
    };
  }

  async setPin(input: SetCardPinInput): Promise<SetCardPinResult> {
    // Lithic Update Card accepts `pin` on programs that support PIN.
    // Virtual cards on many Lithic programs have no PIN enroll — fail closed.
    // Never log pinBlock.
    const attempts: Array<{ method: string; path: string; body: Record<string, unknown> }> = [
      {
        method: "PATCH",
        path: `/v1/cards/${input.providerCardId}`,
        body: { pin: input.pinBlock },
      },
      {
        method: "POST",
        path: `/v1/cards/${input.providerCardId}/pin`,
        body: { pin: input.pinBlock },
      },
    ];
    let lastStatus = 0;
    for (const attempt of attempts) {
      try {
        const body = await partnerFetchJson<{
          pin_status?: string;
          pin_set?: boolean;
          pinSet?: boolean;
        }>(`${this.baseUrl}${attempt.path}`, {
          method: attempt.method,
          headers: this.headers(),
          body: JSON.stringify(attempt.body),
        });
        const pinStatus = (body.pin_status ?? "").toUpperCase();
        const pinSet =
          Boolean(body.pin_set ?? body.pinSet) ||
          pinStatus === "OK" ||
          pinStatus === "SET";
        if (pinSet || pinStatus === "OK") {
          return { providerCardId: input.providerCardId, pinSet: true };
        }
        // PATCH may succeed for other fields without setting PIN.
      } catch (err) {
        if (err instanceof PartnerHttpError) {
          lastStatus = err.status;
          if (err.status === 404 || err.status === 405 || err.status === 400) {
            continue;
          }
        }
        throw err;
      }
    }
    throw new PartnerHttpError(
      `Lithic PIN enroll is not available for this card program (last HTTP ${lastStatus || "n/a"}). Virtual-card PIN is issuer-limited; Bitajo transaction PIN is separate.`,
      lastStatus || 501,
    );
  }

  async createThreeDsChallenge(
    input: ThreeDsChallengeInput,
  ): Promise<ThreeDsChallengeResult> {
    // Sandbox: Lithic simulate endpoint. Production 3DS is network/ACS-driven —
    // Bitajo does not host a fake ACS.
    const simulatePath = "/v1/three_ds_authentication/simulate";
    try {
      const body = await partnerFetchJson<{
        token?: string;
        authentication_result?: string;
        challenge_request_url?: string;
        acs_url?: string;
      }>(`${this.baseUrl}${simulatePath}`, {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({
          card_token: input.providerCardId,
          merchant: {
            descriptor: input.merchantName.slice(0, 40),
            country: "USA",
            mcc: "5812",
          },
          transaction: {
            amount: Number(input.amountMinor),
            currency: input.currency,
          },
        }),
      });
      const challengeId = String(body.token ?? "");
      if (!challengeId) {
        throw new PartnerHttpError("Lithic 3DS simulate returned no token", 502);
      }
      const result = (body.authentication_result ?? "PENDING").toUpperCase();
      const status =
        result === "SUCCESS" || result === "APPROVED"
          ? "approved"
          : result === "DECLINE" || result === "FAILED"
            ? "denied"
            : "pending";
      this.challenges.set(challengeId, {
        providerCardId: input.providerCardId,
        status,
      });
      const acsUrl = body.challenge_request_url || body.acs_url;
      return {
        challengeId,
        status,
        ...(acsUrl ? { acsUrl } : {}),
      };
    } catch (err) {
      if (err instanceof PartnerHttpError && (err.status === 404 || err.status === 405)) {
        // Production Lithic: 3DS arrives as issuer events; no ACS URL from this API.
        const challengeId = `lithic-3ds-${input.providerCardId.slice(0, 8)}-${Date.now()}`;
        this.challenges.set(challengeId, {
          providerCardId: input.providerCardId,
          status: "pending",
        });
        return { challengeId, status: "pending" };
      }
      throw err;
    }
  }

  async resolveThreeDsChallenge(
    input: ResolveThreeDsInput,
  ): Promise<ThreeDsChallengeResult> {
    try {
      const body = await partnerFetchJson<{
        token?: string;
        authentication_result?: string;
      }>(`${this.baseUrl}/v1/three_ds_authentication/${input.challengeId}`, {
        method: "PATCH",
        headers: this.headers(),
        body: JSON.stringify({
          decision: input.approve ? "APPROVE" : "DECLINE",
        }),
      });
      const result = (body.authentication_result ?? "").toUpperCase();
      const status = input.approve
        ? result === "DECLINE" || result === "FAILED"
          ? "denied"
          : "approved"
        : "denied";
      const challenge = this.challenges.get(input.challengeId);
      if (challenge) challenge.status = status;
      return { challengeId: input.challengeId, status };
    } catch (err) {
      if (!(err instanceof PartnerHttpError) || (err.status !== 404 && err.status !== 405)) {
        throw err;
      }
    }
    const challenge = this.challenges.get(input.challengeId);
    if (!challenge) {
      return { challengeId: input.challengeId, status: "denied" };
    }
    challenge.status = input.approve ? "approved" : "denied";
    return { challengeId: input.challengeId, status: challenge.status };
  }

  private mapState(state?: string): "active" | "frozen" | "closed" {
    const s = (state ?? "OPEN").toUpperCase();
    if (s === "PAUSED") return "frozen";
    if (s === "CLOSED") return "closed";
    return "active";
  }
}
