import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { CountryCode, KycTier } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";

/** Country-aware KYC orchestration — mock vendor auto-decision until Smile/Youverify wired. */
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
        vendorRef: `mock-${user.countryCode.toLowerCase()}-${Date.now()}`,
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
      note: "Mock vendor — submit docs + liveness, then /kyc/decide for auto-approve",
    };
  }

  async submitDocument(input: {
    userId: string;
    caseId: string;
    docType: string;
    storageKey: string;
    contentHash?: string;
  }) {
    const kycCase = await this.requireOwnedCase(input.userId, input.caseId);
    if (kycCase.status !== "PENDING" && kycCase.status !== "NEEDS_REVIEW") {
      throw new BadRequestException(`Cannot upload docs in status ${kycCase.status}`);
    }
    const required = this.requiredDocs(kycCase.countryCode, kycCase.tierTarget);
    if (!required.includes(input.docType) && input.docType !== "SELFIE_LIVENESS") {
      throw new BadRequestException(`Unexpected doc type ${input.docType}`);
    }

    const doc = await this.prisma.kycDocument.create({
      data: {
        kycCaseId: kycCase.id,
        docType: input.docType,
        storageKey: input.storageKey,
        contentHash: input.contentHash,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "kyc.document_submitted",
      entityType: "kyc_document",
      entityId: doc.id,
      metadata: { docType: input.docType, caseId: kycCase.id },
    });

    return { document: doc };
  }

  async submitLiveness(input: {
    userId: string;
    caseId: string;
    selfieStorageKey: string;
  }) {
    return this.submitDocument({
      userId: input.userId,
      caseId: input.caseId,
      docType: "SELFIE_LIVENESS",
      storageKey: input.selfieStorageKey,
      contentHash: `liveness-${Date.now()}`,
    });
  }

  async runScreening(input: { userId: string; caseId: string }) {
    const kycCase = await this.requireOwnedCase(input.userId, input.caseId);
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: input.userId },
    });

    // Mock OFAC/local lists — reject only if email/phone contains "sanction"
    const hay = `${user.email} ${user.phone}`.toLowerCase();
    const hit = hay.includes("sanction");

    if (hit) {
      const screening = await this.prisma.screeningHit.create({
        data: {
          userId: input.userId,
          kycCaseId: kycCase.id,
          listName: "MOCK_OFAC",
          matchData: { reason: "email_or_phone_contains_sanction" },
        },
      });
      await this.prisma.kycCase.update({
        where: { id: kycCase.id },
        data: { status: "NEEDS_REVIEW", decisionNote: "Screening hit — manual review" },
      });
      return { cleared: false, hit: screening };
    }

    await this.audit.record({
      actorId: input.userId,
      action: "kyc.screening_cleared",
      entityType: "kyc_case",
      entityId: kycCase.id,
    });
    return { cleared: true, hit: null };
  }

  /** Mock vendor decision — approve when required docs present and screening clear. */
  async decide(input: { userId: string; caseId: string }) {
    const kycCase = await this.requireOwnedCase(input.userId, input.caseId);
    if (kycCase.status === "APPROVED") {
      return { case: kycCase, kycTier: (await this.prisma.user.findUniqueOrThrow({ where: { id: input.userId } })).kycTier };
    }

    const screening = await this.runScreening({
      userId: input.userId,
      caseId: input.caseId,
    });
    if (!screening.cleared) {
      throw new BadRequestException("Screening hit — cannot auto-approve");
    }

    const docs = await this.prisma.kycDocument.findMany({
      where: { kycCaseId: kycCase.id },
    });
    const present = new Set(docs.map((d) => d.docType));
    const required = this.requiredDocs(kycCase.countryCode, kycCase.tierTarget);
    const missing = required.filter((d) => !present.has(d));
    if (missing.length > 0) {
      throw new BadRequestException(`Missing documents: ${missing.join(", ")}`);
    }

    const updated = await this.prisma.kycCase.update({
      where: { id: kycCase.id },
      data: {
        status: "APPROVED",
        decidedAt: new Date(),
        decisionNote: "Mock vendor auto-approve",
      },
    });

    const user = await this.prisma.user.update({
      where: { id: input.userId },
      data: { kycTier: kycCase.tierTarget },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "kyc.approved",
      entityType: "kyc_case",
      entityId: kycCase.id,
      metadata: { kycTier: user.kycTier },
    });

    return { case: updated, kycTier: user.kycTier };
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

  private async requireOwnedCase(userId: string, caseId: string) {
    const kycCase = await this.prisma.kycCase.findUnique({ where: { id: caseId } });
    if (!kycCase || kycCase.userId !== userId) {
      throw new NotFoundException("KYC case not found");
    }
    return kycCase;
  }
}
