import { Injectable } from "@nestjs/common";
import { FEATURE_FLAGS, type FeatureFlagKey, type LaunchCountry } from "@bitajo/shared";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class FeatureFlagsService {
  private readonly overrides = new Map<string, boolean>();

  constructor(private readonly prisma: PrismaService) {
    const raw = process.env.FEATURE_FLAG_OVERRIDES ?? "";
    for (const part of raw.split(",").map((s) => s.trim()).filter(Boolean)) {
      const [key, value] = part.split("=");
      if (key) this.overrides.set(key, value !== "false");
    }
  }

  async isEnabled(key: FeatureFlagKey, countryCode?: LaunchCountry): Promise<boolean> {
    if (this.overrides.has(key)) return this.overrides.get(key)!;

    try {
      const rows = await this.prisma.featureFlag.findMany({
        where: {
          key,
          OR: countryCode
            ? [{ countryCode: null }, { countryCode }]
            : [{ countryCode: null }],
        },
      });
      if (rows.length === 0) {
        return (FEATURE_FLAGS as readonly string[]).includes(key);
      }
      const countrySpecific = countryCode
        ? rows.find((r) => r.countryCode === countryCode)
        : undefined;
      return (countrySpecific ?? rows[0])!.enabled;
    } catch {
      return true;
    }
  }

  async assertEnabled(key: FeatureFlagKey, countryCode?: LaunchCountry) {
    const ok = await this.isEnabled(key, countryCode);
    if (!ok) {
      throw new Error(`Feature disabled: ${key}`);
    }
  }
}
