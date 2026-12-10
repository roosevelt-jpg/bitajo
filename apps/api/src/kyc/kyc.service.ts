import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { CountryCode, KycTier } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";
import { runMockScreening, screeningCleared } from "../domain/screening";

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
      note: "Submit docs + liveness, then wait for staff review (ops KYC queue).",
    };
  }

  /** End-user completion — never auto-approves (CRY-27). */
  async submitForReview(input: { userId: string; caseId: string }) {
    const kycCase = await this.requireOwnedCase(input.userId, input.caseId);
    if (kycCase.status === "APPROVED" || kycCase.status === "REJECTED") {
      return {
        case: kycCase,
        kycTier: (await this.prisma.user.findUniqueOrThrow({ where: { id: input.userId } }))
          .kycTier,
        submitted: true,
      };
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

    const screening = await this.runScreening({
      userId: input.userId,
      caseId: input.caseId,
    });

    const updated = await this.prisma.kycCase.update({
      where: { id: kycCase.id },
      data: {
        status: screening.cleared ? "PENDING" : "NEEDS_REVIEW",
        decisionNote: screening.cleared
          ? "Awaiting staff review"
          : "Screening hit — manual review",
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "kyc.submitted_for_review",
      entityType: "kyc_case",
      entityId: kycCase.id,
      metadata: { status: updated.status, screeningCleared: screening.cleared },
    });

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: input.userId } });
    return { case: updated, kycTier: user.kycTier, submitted: true };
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

    const matches = runMockScreening({
      email: user.email,
      phone: user.phone,
      countryCode: user.countryCode,
    });

    const hits = [];
    for (const match of matches) {
      const row = await this.prisma.screeningHit.create({
        data: {
          userId: input.userId,
          kycCaseId: kycCase.id,
          listName: match.listName,
          matchData: match.matchData as object,
          cleared: false,
        },
      });
      hits.push({ ...row, severity: match.severity });
    }

    if (!screeningCleared(matches)) {
      const hasBlock = matches.some((m) => m.severity === "block");
      await this.prisma.kycCase.update({
        where: { id: kycCase.id },
        data: {
          status: "NEEDS_REVIEW",
          decisionNote: hasBlock
            ? "Sanctions hit — manual review"
            : "PEP hit — analyst review",
        },
      });
      await this.audit.record({
        actorId: input.userId,
        action: "kyc.screening_hit",
        entityType: "kyc_case",
        entityId: kycCase.id,
        metadata: {
          lists: matches.map((m) => m.listName),
          count: matches.length,
        },
      });
      return { cleared: false, hits, hit: hits[0] ?? null };
    }

    await this.audit.record({
      actorId: input.userId,
      action: "kyc.screening_cleared",
      entityType: "kyc_case",
      entityId: kycCase.id,
      metadata: { vendor: "mock-sanctions", listsChecked: ["MOCK_OFAC", "MOCK_UN", "MOCK_PEP"] },
    });
    return { cleared: true, hits: [], hit: null };
  }

  async listOpenScreeningHits(limit = 50) {
    const items = await this.prisma.screeningHit.findMany({
      where: { cleared: false },
      orderBy: { createdAt: "asc" },
      take: Math.min(limit, 100),
    });
    return {
      items: items.map((h) => ({
        id: h.id,
        userId: h.userId,
        kycCaseId: h.kycCaseId,
        listName: h.listName,
        matchData: h.matchData,
        createdAt: h.createdAt,
      })),
    };
  }

  async clearScreeningHit(input: { hitId: string; clearedBy: string; note?: string }) {
    const hit = await this.prisma.screeningHit.findUnique({
      where: { id: input.hitId },
    });
    if (!hit) throw new NotFoundException("Screening hit not found");
    if (hit.cleared) return { hit };

    const updated = await this.prisma.screeningHit.update({
      where: { id: hit.id },
      data: {
        cleared: true,
        clearedBy: input.clearedBy,
        clearedAt: new Date(),
        matchData: {
          ...(typeof hit.matchData === "object" && hit.matchData
            ? (hit.matchData as object)
            : {}),
          clearNote: input.note ?? "Cleared by analyst",
        },
      },
    });

    await this.audit.record({
      actorId: input.clearedBy,
      action: "kyc.screening_cleared_manual",
      entityType: "screening_hit",
      entityId: updated.id,
      metadata: { listName: updated.listName, kycCaseId: updated.kycCaseId },
    });

    return { hit: updated };
  }

  /**
   * @deprecated Public self-approve removed (CRY-27). Prefer staffReview via ops.
   * Kept for internal/tests that still import the method name — throws.
   */
  async decide(_input: { userId: string; caseId: string }): Promise<never> {
    throw new BadRequestException(
      "KYC self-approve is disabled. Use staff review (/ops/kyc/cases/:id/review).",
    );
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

  /** Staff queue — pending / needs-review cases (not the public /kyc/decide path). */
  async listQueue(input?: { status?: string; limit?: number }) {
    const limit = Math.min(input?.limit ?? 50, 100);
    const where =
      input?.status === "APPROVED" || input?.status === "REJECTED"
        ? { status: input.status as "APPROVED" | "REJECTED" }
        : { OR: [{ status: "PENDING" as const }, { status: "NEEDS_REVIEW" as const }] };

    const cases = await this.prisma.kycCase.findMany({
      where,
      orderBy: { createdAt: "asc" },
      take: limit,
      include: {
        user: { select: { id: true, email: true, phone: true, kycTier: true, countryCode: true } },
        documents: { select: { id: true, docType: true, createdAt: true } },
        hits: { where: { cleared: false }, select: { id: true, listName: true } },
      },
    });

    return {
      items: cases.map((c) => ({
        id: c.id,
        userId: c.userId,
        email: c.user.email,
        phone: c.user.phone,
        countryCode: c.countryCode,
        tierTarget: c.tierTarget,
        currentTier: c.user.kycTier,
        status: c.status,
        createdAt: c.createdAt,
        waitingMinutes: Math.round((Date.now() - c.createdAt.getTime()) / 60_000),
        docs: c.documents.map((d: { docType: string }) => d.docType),
        openHits: c.hits.map((h: { listName: string }) => h.listName),
      })),
    };
  }

  async getCaseForStaff(caseId: string) {
    const kycCase = await this.prisma.kycCase.findUnique({
      where: { id: caseId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            kycTier: true,
            countryCode: true,
            createdAt: true,
          },
        },
        documents: true,
        hits: true,
      },
    });
    if (!kycCase) throw new NotFoundException("KYC case not found");
    return {
      case: kycCase,
      requiredDocs: this.requiredDocs(kycCase.countryCode, kycCase.tierTarget),
    };
  }

  /** Staff approve/reject — separate from public mock auto-decide. */
  async staffReview(input: {
    caseId: string;
    decision: "APPROVE" | "REJECT";
    note?: string;
    reviewerId: string;
  }) {
    const kycCase = await this.prisma.kycCase.findUnique({ where: { id: input.caseId } });
    if (!kycCase) throw new NotFoundException("KYC case not found");
    if (kycCase.status !== "PENDING" && kycCase.status !== "NEEDS_REVIEW") {
      throw new BadRequestException(`Cannot review case in status ${kycCase.status}`);
    }

    if (input.decision === "REJECT") {
      const updated = await this.prisma.kycCase.update({
        where: { id: kycCase.id },
        data: {
          status: "REJECTED",
          decidedAt: new Date(),
          decisionNote: input.note ?? "Rejected by staff",
        },
      });
      await this.audit.record({
        actorId: input.reviewerId,
        action: "kyc.rejected_staff",
        entityType: "kyc_case",
        entityId: kycCase.id,
        metadata: { note: input.note ?? null },
      });
      return { case: updated, kycTier: null as string | null };
    }

    const docs = await this.prisma.kycDocument.findMany({ where: { kycCaseId: kycCase.id } });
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
        decisionNote: input.note ?? "Approved by staff",
      },
    });
    const user = await this.prisma.user.update({
      where: { id: kycCase.userId },
      data: { kycTier: kycCase.tierTarget },
    });
    await this.audit.record({
      actorId: input.reviewerId,
      action: "kyc.approved_staff",
      entityType: "kyc_case",
      entityId: kycCase.id,
      metadata: { kycTier: user.kycTier, note: input.note ?? null },
    });
    return { case: updated, kycTier: user.kycTier };
  }

  private async requireOwnedCase(userId: string, caseId: string) {
    const kycCase = await this.prisma.kycCase.findUnique({ where: { id: caseId } });
    if (!kycCase || kycCase.userId !== userId) {
      throw new NotFoundException("KYC case not found");
    }
    return kycCase;
  }
}
