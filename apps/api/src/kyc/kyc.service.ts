import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { CountryCode, KycTier } from "@bitajo/db";
import {
  createKycVendorAdapter,
  type KycIdType,
  type KycVendorDecisionStatus,
} from "@bitajo/partners";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../common/audit/audit.service";
import { runMockScreening, screeningCleared } from "../domain/screening";
import { ensureStaffPrivileges } from "../common/staff-bootstrap";

/** Country-aware KYC — Youverify by default; mock only when mode is explicitly mock. */
@Injectable()
export class KycService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private vendor() {
    return createKycVendorAdapter(process.env.KYC_ADAPTER_MODE);
  }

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

    const vendor = this.vendor();
    const kycCase = await this.prisma.kycCase.create({
      data: {
        userId,
        countryCode: user.countryCode,
        tierTarget,
        status: "PENDING",
        vendorRef: `${vendor.provider}-${user.countryCode.toLowerCase()}-${Date.now()}`,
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

    const vendorResult = await this.submitToVendor({
      userId: input.userId,
      caseId: input.caseId,
      docs,
    });

    let status: "PENDING" | "NEEDS_REVIEW" = screening.cleared ? "PENDING" : "NEEDS_REVIEW";
    let decisionNote = screening.cleared
      ? "Awaiting staff review"
      : "Screening hit — manual review";

    if (vendorResult) {
      if (
        vendorResult.status === "not_found" ||
        vendorResult.status === "failed" ||
        vendorResult.status === "needs_review"
      ) {
        status = "NEEDS_REVIEW";
        decisionNote = `Vendor ${vendorResult.provider}: ${vendorResult.status}${
          vendorResult.message ? ` — ${vendorResult.message}` : ""
        }`;
      } else if (vendorResult.status === "found" && screening.cleared) {
        status = "PENDING";
        decisionNote = `Vendor ${vendorResult.provider}: identity found — awaiting staff review`;
      } else if (vendorResult.status === "pending") {
        decisionNote = `Vendor ${vendorResult.provider}: pending (webhook may update)`;
      }
    }

    const updated = await this.prisma.kycCase.update({
      where: { id: kycCase.id },
      data: {
        status,
        decisionNote,
        ...(vendorResult?.providerRef
          ? { vendorRef: vendorResult.providerRef }
          : {}),
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "kyc.submitted_for_review",
      entityType: "kyc_case",
      entityId: kycCase.id,
      metadata: {
        status: updated.status,
        screeningCleared: screening.cleared,
        vendor: vendorResult?.provider ?? null,
        vendorStatus: vendorResult?.status ?? null,
      },
    });

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: input.userId } });
    return { case: updated, kycTier: user.kycTier, submitted: true };
  }

  /** Poll live vendor status (Youverify) and refresh case notes — staff still decides. */
  async refreshVendorStatus(input: { userId: string; caseId: string }) {
    const kycCase = await this.requireOwnedCase(input.userId, input.caseId);
    if (!kycCase.vendorRef) {
      throw new BadRequestException("No vendor reference on case");
    }
    const vendor = this.vendor();
    const status = await vendor.getStatus(kycCase.vendorRef);
    const mapped = mapVendorToCaseNote(status.status, vendor.provider, status.message);
    const updated = await this.prisma.kycCase.update({
      where: { id: kycCase.id },
      data: {
        status: mapped.caseStatus,
        decisionNote: mapped.note,
      },
    });
    await this.audit.record({
      actorId: input.userId,
      action: "kyc.vendor_status_refreshed",
      entityType: "kyc_case",
      entityId: kycCase.id,
      metadata: { vendorStatus: status.status, provider: vendor.provider },
    });
    return { case: updated, vendor: status };
  }

  /** Inbound Youverify (or mock) webhook — updates case; never auto-approves tier. */
  async applyVendorWebhook(input: {
    providerEventId: string;
    rawBody: string;
    signatureHeader: string;
    payload: Record<string, unknown>;
  }) {
    const vendor = this.vendor();
    const secret =
      process.env.YOUVERIFY_WEBHOOK_SECRET?.trim() ||
      process.env.WEBHOOK_SECRET_KYC?.trim() ||
      "";
    const valid = vendor.verifyWebhookSignature({
      rawBody: input.rawBody,
      signatureHeader: input.signatureHeader,
      secret,
    });
    if (!valid && process.env.NODE_ENV === "production") {
      throw new BadRequestException("Invalid KYC webhook signature");
    }

    const mapped = vendor.mapWebhook(input.payload);
    if (!mapped) {
      return { status: "IGNORED" as const, reason: "unmapped_event" };
    }

    const existing = await this.prisma.webhookEvent.findUnique({
      where: {
        provider_providerEventId: {
          provider: vendor.provider,
          providerEventId: mapped.providerEventId || input.providerEventId,
        },
      },
    });
    if (existing) {
      return { status: "DUPLICATE" as const, id: existing.id };
    }

    const event = await this.prisma.webhookEvent.create({
      data: {
        provider: vendor.provider,
        providerEventId: mapped.providerEventId || input.providerEventId,
        payload: input.payload as object,
        signatureValid: valid,
        status: "RECEIVED",
      },
    });

    const kycCase = mapped.caseId
      ? await this.prisma.kycCase.findUnique({ where: { id: mapped.caseId } })
      : await this.prisma.kycCase.findFirst({
          where: { vendorRef: mapped.providerRef },
          orderBy: { createdAt: "desc" },
        });

    if (kycCase && kycCase.status !== "APPROVED" && kycCase.status !== "REJECTED") {
      const note = mapVendorToCaseNote(
        mapped.status,
        vendor.provider,
        mapped.allValidationPassed === false
          ? "validation mismatch"
          : undefined,
      );
      await this.prisma.kycCase.update({
        where: { id: kycCase.id },
        data: {
          status: note.caseStatus,
          decisionNote: note.note,
          vendorRef: mapped.providerRef,
        },
      });
    }

    await this.prisma.webhookEvent.update({
      where: { id: event.id },
      data: { status: "PROCESSED", processedAt: new Date() },
    });

    await this.audit.record({
      action: "webhook.kyc.processed",
      entityType: "webhook_event",
      entityId: event.id,
      metadata: {
        providerRef: mapped.providerRef,
        vendorStatus: mapped.status,
        caseId: kycCase?.id ?? null,
      },
    });

    return {
      status: "PROCESSED" as const,
      id: event.id,
      caseId: kycCase?.id ?? null,
      signatureValid: valid,
    };
  }

  private async submitToVendor(input: {
    userId: string;
    caseId: string;
    docs: Array<{ docType: string; storageKey: string; contentHash?: string | null }>;
  }) {
    const vendor = this.vendor();
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: input.userId },
    });
    const idDoc = pickPrimaryIdDoc(user.countryCode, input.docs);
    if (!idDoc) {
      return null;
    }
    const selfie = input.docs.find((d) => d.docType === "SELFIE_LIVENESS");
    try {
      return await vendor.submitIdentity({
        caseId: input.caseId,
        userId: input.userId,
        countryCode: user.countryCode as "NG" | "GH",
        idType: idDoc.docType as KycIdType,
        idNumber: idDoc.contentHash?.trim() || idDoc.storageKey,
        selfieImageUrlOrBase64: selfie?.storageKey,
        metadata: { email: user.email, phone: user.phone },
      });
    } catch (err) {
      await this.audit.record({
        actorId: input.userId,
        action: "kyc.vendor_submit_failed",
        entityType: "kyc_case",
        entityId: input.caseId,
        metadata: {
          provider: vendor.provider,
          error: err instanceof Error ? err.message : "vendor error",
        },
      });
      return {
        provider: vendor.provider,
        providerRef: `fail-${input.caseId}`,
        status: "failed" as KycVendorDecisionStatus,
        message: err instanceof Error ? err.message : "vendor submit failed",
      };
    }
  }

  async submitDocument(input: {
    userId: string;
    caseId: string;
    docType: string;
    storageKey: string;
    contentHash?: string;
    idNumber?: string;
  }) {
    if (/^(mock:\/\/|mobile-id-|mobile-liveness-)/i.test(input.storageKey)) {
      throw new BadRequestException("Upload the document photo before submitting");
    }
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
        contentHash: input.idNumber?.trim() || input.contentHash,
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

    const vendor = this.vendor();
    let matches = runMockScreening({
      email: user.email,
      phone: user.phone,
      countryCode: user.countryCode,
    });
    if (vendor.provider !== "mock-kyc") {
      try {
        const screened = await vendor.screenSubject({
          caseId: kycCase.id,
          userId: input.userId,
          countryCode: user.countryCode,
          query: user.email.split("@")[0] ?? user.email,
          email: user.email,
          phone: user.phone,
        });
        matches = screened.hits.map((h) => ({
          listName: h.listName as
            | "MOCK_OFAC"
            | "MOCK_UN"
            | "MOCK_PEP"
            | "YOUVERIFY_SANCTIONS"
            | "YOUVERIFY_PEP",
          severity: h.severity,
          matchData: { ...h.matchData, provider: screened.provider, providerRef: screened.providerRef },
        }));
      } catch (err) {
        matches = [
          {
            listName: "MOCK_OFAC",
            severity: "review",
            matchData: {
              vendor: vendor.provider,
              reason: "screening_unavailable",
              error: err instanceof Error ? err.message : "screening failed",
            },
          },
        ];
      }
    }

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
      metadata: {
        vendor: this.vendor().provider,
        listsChecked:
          this.vendor().provider === "mock-kyc"
            ? ["MOCK_OFAC", "MOCK_UN", "MOCK_PEP"]
            : ["YOUVERIFY_SANCTIONS", "YOUVERIFY_PEP"],
      },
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
    const staff = await ensureStaffPrivileges(this.prisma, userId);
    const staffRole = staff?.staffRole ?? user.staffRole;
    return {
      kycTier: staff?.kycTier ?? user.kycTier,
      countryCode: user.countryCode,
      requiredDocs: this.requiredDocs(user.countryCode, "L1"),
      latestCase: latest,
      staffRole,
      staffExempt: Boolean(staffRole),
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

function pickPrimaryIdDoc(
  country: CountryCode,
  docs: Array<{ docType: string; storageKey: string; contentHash?: string | null }>,
): { docType: string; storageKey: string; contentHash?: string | null } | null {
  const preference =
    country === "NG"
      ? ["NIN", "BVN", "GOV_ID", "PASSPORT"]
      : ["GHANA_CARD", "SSNIT", "GOV_ID", "PASSPORT"];
  for (const type of preference) {
    const hit = docs.find((d) => d.docType === type && d.storageKey?.trim());
    if (hit) return hit;
  }
  return null;
}

function mapVendorToCaseNote(
  status: KycVendorDecisionStatus,
  provider: string,
  message?: string,
): { caseStatus: "PENDING" | "NEEDS_REVIEW"; note: string } {
  if (status === "found" || status === "pending") {
    return {
      caseStatus: "PENDING",
      note: `Vendor ${provider}: ${status}${message ? ` — ${message}` : ""} — awaiting staff review`,
    };
  }
  return {
    caseStatus: "NEEDS_REVIEW",
    note: `Vendor ${provider}: ${status}${message ? ` — ${message}` : ""}`,
  };
}
