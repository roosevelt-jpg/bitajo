import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { CountryCode, KycTier } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";

/** Country-aware KYC orchestration stubs — vendor wiring in later phase. */
@Injectable()
export class KycService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  requiredDocs(country: CountryCode, tier: KycTier): string[] {
    if (tier === "L0") return [];
    if (country === "NG") {
      return tier === "L1"
        ? ["NIN", "GOV_ID", "SELFIE_LIVENESS"]
        : ["NIN", "GOV_ID", "SELFIE_LIVENESS", "PROOF_OF_ADDRESS"];
    }
    return tier === "L1"
      ? ["GHANA_CARD", "SELFIE_LIVENESS"]
      : ["GHANA_CARD", "SELFIE_LIVENESS", "PROOF_OF_ADDRESS"];
  }

  async startCase(userId: string, tierTarget: KycTier = "L1") {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    if (tierTarget === "L0") throw new BadRequestException("L0 requires no case");

    const kycCase = await this.prisma.kycCase.create({
      data: {
        userId,
        countryCode: user.countryCode,
        tierTarget,
        status: "PENDING",
        vendorRef: `stub-${user.countryCode.toLowerCase()}-${Date.now()}`,
      },
    });

    await this.audit.record({
      actorId: userId,
      action: "kyc.case_started",
      entityType: "kyc_case",
      entityId: kycCase.id,
      metadata: { tierTarget, countryCode: user.countryCode },
    });

    return {
      case: kycCase,
      requiredDocs: this.requiredDocs(user.countryCode, tierTarget),
      note: "Stub — Smile ID / Youverify integration pending",
    };
  }

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    const latest = await this.prisma.kycCase.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { documents: true, hits: true },
    });
    return {
      kycTier: user.kycTier,
      countryCode: user.countryCode,
      requiredDocs: this.requiredDocs(user.countryCode, "L1"),
      latestCase: latest,
    };
  }
}
