import type { LaunchCountry } from "@bitajo/shared";

export type CardStatus = "active" | "frozen" | "closed";

export interface IssueVirtualCardInput {
  userId: string;
  countryCode: LaunchCountry;
  currency: "USD";
  displayName: string;
  dailyLimitMinor: bigint;
  monthlyLimitMinor: bigint;
}

export interface IssueVirtualCardResult {
  provider: string;
  providerCardId: string;
  last4: string;
  /** Tokenized PAN — never full PAN in our DB */
  panToken: string;
  expMonth: number;
  expYear: number;
  status: CardStatus;
}

export interface FreezeCardInput {
  providerCardId: string;
  freeze: boolean;
}

export interface FreezeCardResult {
  providerCardId: string;
  status: CardStatus;
}

export interface TopUpCardInput {
  providerCardId: string;
  amountMinor: bigint;
  idempotencyKey: string;
}

export interface TopUpCardResult {
  provider: string;
  providerRef: string;
  status: "posted" | "failed";
  balanceMinor: bigint;
}

export interface SetSpendControlsInput {
  providerCardId: string;
  dailyLimitMinor?: bigint;
  monthlyLimitMinor?: bigint;
  mccBlocks?: string[];
  onlineEnabled?: boolean;
  atmEnabled?: boolean;
}

export interface SpendControlsResult {
  providerCardId: string;
  dailyLimitMinor: bigint;
  monthlyLimitMinor: bigint;
  mccBlocks: string[];
  onlineEnabled: boolean;
  atmEnabled: boolean;
}

/** PIN set/change hook — PCI: PIN never logged; issuer owns PIN block */
export interface SetCardPinInput {
  providerCardId: string;
  /** Encrypted PIN block from secure input — mock accepts any 4–6 digit string */
  pinBlock: string;
}

export interface SetCardPinResult {
  providerCardId: string;
  pinSet: boolean;
}

/** 3DS challenge hook */
export interface ThreeDsChallengeInput {
  providerCardId: string;
  amountMinor: bigint;
  merchantName: string;
  currency: "USD";
}

export interface ThreeDsChallengeResult {
  challengeId: string;
  status: "pending" | "approved" | "denied";
  acsUrl?: string;
}

export interface ResolveThreeDsInput {
  challengeId: string;
  approve: boolean;
}

export interface CardProgramAdapter {
  readonly provider: string;
  issueCard(input: IssueVirtualCardInput): Promise<IssueVirtualCardResult>;
  freezeCard(input: FreezeCardInput): Promise<FreezeCardResult>;
  topUp(input: TopUpCardInput): Promise<TopUpCardResult>;
  setSpendControls(input: SetSpendControlsInput): Promise<SpendControlsResult>;
  setPin(input: SetCardPinInput): Promise<SetCardPinResult>;
  createThreeDsChallenge(input: ThreeDsChallengeInput): Promise<ThreeDsChallengeResult>;
  resolveThreeDsChallenge(input: ResolveThreeDsInput): Promise<ThreeDsChallengeResult>;
}
