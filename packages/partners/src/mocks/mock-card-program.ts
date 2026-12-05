import { CardProgramBaseAdapter } from "../cards/adapter.js";
import type {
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

type CardState = {
  status: "active" | "frozen" | "closed";
  balanceMinor: bigint;
  dailyLimitMinor: bigint;
  monthlyLimitMinor: bigint;
  mccBlocks: string[];
  onlineEnabled: boolean;
  atmEnabled: boolean;
  pinSet: boolean;
  last4: string;
  panToken: string;
  expMonth: number;
  expYear: number;
};

type ChallengeState = {
  providerCardId: string;
  amountMinor: bigint;
  merchantName: string;
  status: "pending" | "approved" | "denied";
};

export class MockCardProgramAdapter extends CardProgramBaseAdapter {
  readonly provider = "mock-card-program";
  private readonly cards = new Map<string, CardState>();
  private readonly challenges = new Map<string, ChallengeState>();
  private seq = 0;

  async issueCard(input: IssueVirtualCardInput): Promise<IssueVirtualCardResult> {
    this.seq += 1;
    const providerCardId = `card-${input.userId.slice(-6)}-${this.seq}`;
    const last4 = String(1000 + (this.seq % 9000)).slice(-4);
    const state: CardState = {
      status: "active",
      balanceMinor: 0n,
      dailyLimitMinor: input.dailyLimitMinor,
      monthlyLimitMinor: input.monthlyLimitMinor,
      mccBlocks: ["7995"], // gambling MCC blocked by default
      onlineEnabled: true,
      atmEnabled: false,
      pinSet: false,
      last4,
      panToken: `tok_pan_${providerCardId}`,
      expMonth: 12,
      expYear: new Date().getFullYear() + 3,
    };
    this.cards.set(providerCardId, state);
    return {
      provider: this.provider,
      providerCardId,
      last4: state.last4,
      panToken: state.panToken,
      expMonth: state.expMonth,
      expYear: state.expYear,
      status: state.status,
    };
  }

  async freezeCard(input: FreezeCardInput): Promise<FreezeCardResult> {
    const card = this.requireCard(input.providerCardId);
    card.status = input.freeze ? "frozen" : "active";
    return { providerCardId: input.providerCardId, status: card.status };
  }

  async topUp(input: TopUpCardInput): Promise<TopUpCardResult> {
    const card = this.requireCard(input.providerCardId);
    if (card.status !== "active") {
      return {
        provider: this.provider,
        providerRef: `topup-fail-${input.idempotencyKey}`,
        status: "failed",
        balanceMinor: card.balanceMinor,
      };
    }
    card.balanceMinor += input.amountMinor;
    return {
      provider: this.provider,
      providerRef: `topup-${input.idempotencyKey}`,
      status: "posted",
      balanceMinor: card.balanceMinor,
    };
  }

  async setSpendControls(input: SetSpendControlsInput): Promise<SpendControlsResult> {
    const card = this.requireCard(input.providerCardId);
    if (input.dailyLimitMinor !== undefined) card.dailyLimitMinor = input.dailyLimitMinor;
    if (input.monthlyLimitMinor !== undefined) {
      card.monthlyLimitMinor = input.monthlyLimitMinor;
    }
    if (input.mccBlocks !== undefined) card.mccBlocks = input.mccBlocks;
    if (input.onlineEnabled !== undefined) card.onlineEnabled = input.onlineEnabled;
    if (input.atmEnabled !== undefined) card.atmEnabled = input.atmEnabled;
    return {
      providerCardId: input.providerCardId,
      dailyLimitMinor: card.dailyLimitMinor,
      monthlyLimitMinor: card.monthlyLimitMinor,
      mccBlocks: [...card.mccBlocks],
      onlineEnabled: card.onlineEnabled,
      atmEnabled: card.atmEnabled,
    };
  }

  async setPin(input: SetCardPinInput): Promise<SetCardPinResult> {
    const card = this.requireCard(input.providerCardId);
    if (!/^\d{4,6}$/.test(input.pinBlock)) {
      return { providerCardId: input.providerCardId, pinSet: card.pinSet };
    }
    card.pinSet = true;
    return { providerCardId: input.providerCardId, pinSet: true };
  }

  async createThreeDsChallenge(
    input: ThreeDsChallengeInput,
  ): Promise<ThreeDsChallengeResult> {
    this.requireCard(input.providerCardId);
    const challengeId = `3ds-${Date.now()}-${++this.seq}`;
    this.challenges.set(challengeId, {
      providerCardId: input.providerCardId,
      amountMinor: input.amountMinor,
      merchantName: input.merchantName,
      status: "pending",
    });
    return {
      challengeId,
      status: "pending",
      acsUrl: `https://mock-acs.bitajo.local/challenge/${challengeId}`,
    };
  }

  async resolveThreeDsChallenge(
    input: ResolveThreeDsInput,
  ): Promise<ThreeDsChallengeResult> {
    const challenge = this.challenges.get(input.challengeId);
    if (!challenge) {
      return { challengeId: input.challengeId, status: "denied" };
    }
    challenge.status = input.approve ? "approved" : "denied";
    return {
      challengeId: input.challengeId,
      status: challenge.status,
      acsUrl: `https://mock-acs.bitajo.local/challenge/${input.challengeId}`,
    };
  }

  private requireCard(providerCardId: string): CardState {
    const card = this.cards.get(providerCardId);
    if (!card) throw new Error(`Unknown mock card ${providerCardId}`);
    return card;
  }
}
