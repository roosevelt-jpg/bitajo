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
} from "./types.js";

export abstract class CardProgramBaseAdapter implements CardProgramAdapter {
  abstract readonly provider: string;
  abstract issueCard(input: IssueVirtualCardInput): Promise<IssueVirtualCardResult>;
  abstract freezeCard(input: FreezeCardInput): Promise<FreezeCardResult>;
  abstract topUp(input: TopUpCardInput): Promise<TopUpCardResult>;
  abstract setSpendControls(input: SetSpendControlsInput): Promise<SpendControlsResult>;
  abstract setPin(input: SetCardPinInput): Promise<SetCardPinResult>;
  abstract createThreeDsChallenge(
    input: ThreeDsChallengeInput,
  ): Promise<ThreeDsChallengeResult>;
  abstract resolveThreeDsChallenge(
    input: ResolveThreeDsInput,
  ): Promise<ThreeDsChallengeResult>;
}
