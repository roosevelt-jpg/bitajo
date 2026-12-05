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
import { partnerFetchJson, requireEnv } from "./http.js";

/**
 * Generic card-program HTTP client (Visa/MC BIN sponsor / BaaS).
 * Base URL + API key from env — never commit secrets.
 */
export class HttpCardProgramAdapter implements CardProgramAdapter {
  readonly provider = process.env.CARD_PROGRAM_PROVIDER_NAME?.trim() || "card-program-http";
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor() {
    this.baseUrl = requireEnv("CARD_PROGRAM_BASE_URL").replace(/\/$/, "");
    this.apiKey = requireEnv("CARD_PROGRAM_API_KEY");
  }

  private headers(idempotencyKey?: string) {
    const h: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    };
    if (idempotencyKey) h["Idempotency-Key"] = idempotencyKey;
    return h;
  }

  async issueCard(input: IssueVirtualCardInput): Promise<IssueVirtualCardResult> {
    const body = await partnerFetchJson<{
      id: string;
      last4: string;
      panToken: string;
      expMonth: number;
      expYear: number;
      status?: string;
    }>(`${this.baseUrl}/v1/cards`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        userId: input.userId,
        countryCode: input.countryCode,
        currency: input.currency,
        displayName: input.displayName,
        dailyLimitMinor: input.dailyLimitMinor.toString(),
        monthlyLimitMinor: input.monthlyLimitMinor.toString(),
      }),
    });
    return {
      provider: this.provider,
      providerCardId: body.id,
      last4: body.last4,
      panToken: body.panToken,
      expMonth: body.expMonth,
      expYear: body.expYear,
      status: body.status === "frozen" ? "frozen" : "active",
    };
  }

  async freezeCard(input: FreezeCardInput): Promise<FreezeCardResult> {
    const body = await partnerFetchJson<{ status: string }>(
      `${this.baseUrl}/v1/cards/${input.providerCardId}/freeze`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({ freeze: input.freeze }),
      },
    );
    return {
      providerCardId: input.providerCardId,
      status: body.status === "frozen" || input.freeze ? "frozen" : "active",
    };
  }

  async topUp(input: TopUpCardInput): Promise<TopUpCardResult> {
    const body = await partnerFetchJson<{
      id?: string;
      status?: string;
      balanceMinor?: string | number;
    }>(`${this.baseUrl}/v1/cards/${input.providerCardId}/top-ups`, {
      method: "POST",
      headers: this.headers(input.idempotencyKey),
      body: JSON.stringify({
        amountMinor: input.amountMinor.toString(),
        idempotencyKey: input.idempotencyKey,
      }),
    });
    return {
      provider: this.provider,
      providerRef: String(body.id ?? input.idempotencyKey),
      status: body.status === "failed" ? "failed" : "posted",
      balanceMinor: BigInt(body.balanceMinor ?? 0),
    };
  }

  async setSpendControls(input: SetSpendControlsInput): Promise<SpendControlsResult> {
    const body = await partnerFetchJson<{
      dailyLimitMinor: string | number;
      monthlyLimitMinor: string | number;
      mccBlocks: string[];
      onlineEnabled: boolean;
      atmEnabled: boolean;
    }>(`${this.baseUrl}/v1/cards/${input.providerCardId}/controls`, {
      method: "PUT",
      headers: this.headers(),
      body: JSON.stringify({
        dailyLimitMinor: input.dailyLimitMinor?.toString(),
        monthlyLimitMinor: input.monthlyLimitMinor?.toString(),
        mccBlocks: input.mccBlocks,
        onlineEnabled: input.onlineEnabled,
        atmEnabled: input.atmEnabled,
      }),
    });
    return {
      providerCardId: input.providerCardId,
      dailyLimitMinor: BigInt(body.dailyLimitMinor),
      monthlyLimitMinor: BigInt(body.monthlyLimitMinor),
      mccBlocks: body.mccBlocks ?? [],
      onlineEnabled: body.onlineEnabled,
      atmEnabled: body.atmEnabled,
    };
  }

  async setPin(input: SetCardPinInput): Promise<SetCardPinResult> {
    const body = await partnerFetchJson<{ pinSet: boolean }>(
      `${this.baseUrl}/v1/cards/${input.providerCardId}/pin`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify({ pinBlock: input.pinBlock }),
      },
    );
    return { providerCardId: input.providerCardId, pinSet: Boolean(body.pinSet) };
  }

  async createThreeDsChallenge(
    input: ThreeDsChallengeInput,
  ): Promise<ThreeDsChallengeResult> {
    const body = await partnerFetchJson<{
      challengeId: string;
      status: string;
      acsUrl?: string;
    }>(`${this.baseUrl}/v1/cards/${input.providerCardId}/3ds`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        amountMinor: input.amountMinor.toString(),
        merchantName: input.merchantName,
        currency: input.currency,
      }),
    });
    return {
      challengeId: body.challengeId,
      status: (body.status as ThreeDsChallengeResult["status"]) ?? "pending",
      acsUrl: body.acsUrl,
    };
  }

  async resolveThreeDsChallenge(
    input: ResolveThreeDsInput,
  ): Promise<ThreeDsChallengeResult> {
    const body = await partnerFetchJson<{
      challengeId: string;
      status: string;
      acsUrl?: string;
    }>(`${this.baseUrl}/v1/3ds/${input.challengeId}/resolve`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ approve: input.approve }),
    });
    return {
      challengeId: body.challengeId ?? input.challengeId,
      status: (body.status as ThreeDsChallengeResult["status"]) ?? "denied",
      acsUrl: body.acsUrl,
    };
  }
}
