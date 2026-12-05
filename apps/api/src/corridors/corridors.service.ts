import { ForbiddenException, Injectable } from "@nestjs/common";
import {
  CORRIDOR_FLAG,
  EXPANSION_CONVERT_PAIRS,
  EXPANSION_COUNTRIES,
  EXPANSION_HOME_FIAT,
  EXPANSION_PHONE_PREFIX,
  LAUNCH_COUNTRIES,
  HOME_FIAT,
  type ExpansionCountry,
  type FeatureFlagKey,
} from "@bitajo/shared";
import { createExpansionCorridorAdapter } from "@bitajo/partners";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { incr } from "../common/observability/observability";

@Injectable()
export class CorridorsService {
  constructor(private readonly flags: FeatureFlagsService) {}

  async list() {
    const live = LAUNCH_COUNTRIES.map((c) => ({
      countryCode: c,
      homeFiat: HOME_FIAT[c],
      status: "live" as const,
      corridorFlag: null,
      enabled: true,
    }));

    const expansion = [];
    for (const c of EXPANSION_COUNTRIES) {
      const flag = CORRIDOR_FLAG[c];
      const enabled = await this.flags.isEnabled(flag);
      incr("corridor.flag_check", { country: c, enabled: String(enabled) });
      expansion.push({
        countryCode: c,
        homeFiat: EXPANSION_HOME_FIAT[c],
        phonePrefix: EXPANSION_PHONE_PREFIX[c],
        status: enabled ? ("enabled_scaffold" as const) : ("scaffolded_off" as const),
        corridorFlag: flag,
        enabled,
        depositFlag: `deposits.${EXPANSION_HOME_FIAT[c].toLowerCase()}` as FeatureFlagKey,
        payoutFlag: `payouts.${EXPANSION_HOME_FIAT[c].toLowerCase()}` as FeatureFlagKey,
      });
    }

    return {
      live,
      expansion,
      expansionConvertPairs: EXPANSION_CONVERT_PAIRS,
      note: "KES/ZAR/UGX/RWF rails are scaffolded and feature-flagged OFF. NG+GH remain live.",
    };
  }

  /** Smoke the mock adapter only when corridor flag is on */
  async smokeTest(countryCode: ExpansionCountry) {
    const flag = CORRIDOR_FLAG[countryCode];
    const enabled = await this.flags.isEnabled(flag);
    if (!enabled) {
      throw new ForbiddenException(
        `Corridor ${countryCode} disabled (${flag}). Enable flag to exercise scaffold.`,
      );
    }

    const adapter = createExpansionCorridorAdapter(
      countryCode,
      process.env.EXPANSION_ADAPTER_MODE ?? "mock",
    );
    const va = await adapter.createVirtualAccount({
      userId: "smoke-user",
      countryCode,
      assetCode: EXPANSION_HOME_FIAT[countryCode],
      accountName: "Bitajo Smoke",
    });
    return {
      countryCode,
      enabled: true,
      provider: adapter.provider,
      sampleVa: va,
    };
  }
}
