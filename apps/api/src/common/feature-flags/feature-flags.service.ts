import { ForbiddenException, Injectable } from "@nestjs/common";
import {
  FEATURE_FLAGS,
  isFeatureFlagDefaultOff,
  type FeatureFlagKey,
  type LaunchCountry,
} from "@bitajo/shared";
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
        if (isFeatureFlagDefaultOff(key)) return false;
        return (FEATURE_FLAGS as readonly string[]).includes(key);
      }
      const countrySpecific = countryCode
        ? rows.find((r) => r.countryCode === countryCode)
        : undefined;
      return (countrySpecific ?? rows[0])!.enabled;
    } catch {
      // Fail closed for default-off flags (expansion corridors / advanced fraud)
      if (isFeatureFlagDefaultOff(key)) return false;
      return true;
    }
  }

  async assertEnabled(key: FeatureFlagKey, countryCode?: LaunchCountry) {
    const ok = await this.isEnabled(key, countryCode);
    if (!ok) {
      throw new ForbiddenException(`Feature disabled: ${key}`);
    }
  }

  /** Kill switch helper for rails — persists override in DB when available */
  async setFlag(key: FeatureFlagKey, enabled: boolean, countryCode?: LaunchCountry) {
    this.overrides.set(key, enabled);
    try {
      const existing = await this.prisma.featureFlag.findFirst({
        where: { key, countryCode: countryCode ?? null },
      });
      if (existing) {
        return this.prisma.featureFlag.update({
          where: { id: existing.id },
          data: { enabled },
        });
      }
      return this.prisma.featureFlag.create({
        data: {
          key,
          enabled,
          countryCode: countryCode ?? null,
          description: `Rail kill switch ${key}`,
        },
      });
    } catch {
      return { key, enabled, inMemoryOnly: true };
    }
  }
}
