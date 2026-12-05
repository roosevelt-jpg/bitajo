import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { HOME_FIAT, type LaunchCountry } from "@bitajo/shared";
import { createFiatAdapter } from "@bitajo/partners";
import type { Prisma } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import { resourceDedupeStatus, signOutboundWebhook } from "../domain/money-rails";

function hashApiKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

@Injectable()
export class BusinessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  async createOrganization(input: {
    userId: string;
    name: string;
    countryCode: string;
    sandbox?: boolean;
  }) {
    await this.flags.assertEnabled("b2b.api");
    const user = await this.requireUser(input.userId);
    if (input.countryCode !== "NG" && input.countryCode !== "GH") {
      throw new BadRequestException("Organization country must be NG or GH");
    }

    const org = await this.prisma.organization.create({
      data: {
        name: input.name,
        countryCode: input.countryCode,
        sandbox: input.sandbox ?? true,
        members: {
          create: { userId: user.id, role: "OWNER" },
        },
        kybCases: {
          create: {
            countryCode: input.countryCode,
            status: "NOT_STARTED",
            companyName: input.name,
          },
        },
      },
      include: { members: true, kybCases: true },
    });

    await this.audit.record({
      actorId: user.id,
      action: "b2b.org.create",
      entityType: "organization",
      entityId: org.id,
      metadata: { countryCode: input.countryCode, sandbox: org.sandbox },
    });

    return { organization: this.serializeOrg(org) };
  }

  async listOrganizations(userId: string) {
    await this.requireUser(userId);
    const memberships = await this.prisma.orgMember.findMany({
      where: { userId },
      include: { organization: { include: { kybCases: true } } },
    });
    return {
      items: memberships.map((m) => ({
        role: m.role,
        organization: this.serializeOrg(m.organization),
      })),
    };
  }

  async submitKyb(input: {
    userId: string;
    organizationId: string;
    companyName: string;
    registrationNo: string;
  }) {
    await this.flags.assertEnabled("b2b.kyb");
    await this.requireOrgMember(input.userId, input.organizationId);
    const kyb = await this.prisma.kybCase.findFirst({
      where: { organizationId: input.organizationId },
      orderBy: { createdAt: "desc" },
    });
    if (!kyb) throw new NotFoundException("KYB case not found");

    const updated = await this.prisma.kybCase.update({
      where: { id: kyb.id },
      data: {
        companyName: input.companyName,
        registrationNo: input.registrationNo,
        status: "PENDING",
      },
    });

    // Mock auto-approve for sandbox orgs
    const org = await this.prisma.organization.findUnique({
      where: { id: input.organizationId },
    });
    if (org?.sandbox) {
      const approved = await this.prisma.kybCase.update({
        where: { id: updated.id },
        data: {
          status: "APPROVED",
          decisionNote: "Sandbox mock auto-approve",
          decidedAt: new Date(),
        },
      });
      return { kyb: approved };
    }

    return { kyb: updated };
  }

  async createApiKey(input: {
    userId: string;
    organizationId: string;
    name: string;
  }) {
    await this.flags.assertEnabled("b2b.api");
    const org = await this.requireOrgMember(input.userId, input.organizationId);
    const rawSecret = `bj_${org.sandbox ? "test" : "live"}_${randomBytes(24).toString("hex")}`;
    const keyPrefix = rawSecret.slice(0, 16);
    const row = await this.prisma.apiKey.create({
      data: {
        organizationId: input.organizationId,
        name: input.name,
        keyPrefix,
        keyHash: hashApiKey(rawSecret),
        sandbox: org.sandbox,
      },
    });

    await this.audit.record({
      actorId: input.userId,
      action: "b2b.apikey.create",
      entityType: "api_key",
      entityId: row.id,
      metadata: { keyPrefix, sandbox: org.sandbox },
    });

    return {
      apiKey: {
        id: row.id,
        name: row.name,
        keyPrefix: row.keyPrefix,
        sandbox: row.sandbox,
        createdAt: row.createdAt,
      },
      /** Shown once — store securely */
      secret: rawSecret,
    };
  }

  async listApiKeys(userId: string, organizationId: string) {
    await this.requireOrgMember(userId, organizationId);
    const keys = await this.prisma.apiKey.findMany({
      where: { organizationId, revokedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return {
      items: keys.map((k) => ({
        id: k.id,
        name: k.name,
        keyPrefix: k.keyPrefix,
        sandbox: k.sandbox,
        lastUsedAt: k.lastUsedAt,
        createdAt: k.createdAt,
      })),
    };
  }

  async registerWebhook(input: {
    userId: string;
    organizationId: string;
    url: string;
    events: string[];
  }) {
    await this.flags.assertEnabled("b2b.api");
    await this.requireOrgMember(input.userId, input.organizationId);
    const secret = `whsec_${randomBytes(16).toString("hex")}`;
    const endpoint = await this.prisma.webhookEndpoint.create({
      data: {
        organizationId: input.organizationId,
        url: input.url,
        secret,
        events: input.events.length ? input.events : ["payout.settled", "checkout.paid"],
      },
    });
    return {
      endpoint: {
        id: endpoint.id,
        url: endpoint.url,
        events: endpoint.events,
        active: endpoint.active,
      },
      secret,
    };
  }

  async listWebhooks(userId: string, organizationId: string) {
    await this.requireOrgMember(userId, organizationId);
    const endpoints = await this.prisma.webhookEndpoint.findMany({
      where: { organizationId, active: true },
    });
    return {
      items: endpoints.map((e) => ({
        id: e.id,
        url: e.url,
        events: e.events,
        active: e.active,
        createdAt: e.createdAt,
      })),
    };
  }

  /** Sandbox B2B payout via API key auth */
  async sandboxPayout(input: {
    apiKey: string;
    amountMinor: string;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    idempotencyKey: string;
  }) {
    await this.flags.assertEnabled("b2b.api");
    const org = await this.authenticateApiKey(input.apiKey);
    if (!org.sandbox) {
      throw new BadRequestException("Live payouts require licensed rails — sandbox only in Phase 3");
    }

    const country = org.countryCode as LaunchCountry;
    const assetCode = HOME_FIAT[country];
    await this.flags.assertEnabled(
      country === "NG" ? "payouts.ngn" : "payouts.ghs",
      country,
    );

    const existing = await this.prisma.payout.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    const dedupe = resourceDedupeStatus(existing);
    if (dedupe.duplicate && existing) {
      return {
        payout: {
          id: existing.id,
          status: existing.status,
          amountMinor: existing.amountMinor.toString(),
          assetCode: existing.assetCode,
          providerRef: existing.providerRef,
        },
        duplicate: true,
      };
    }

    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");

    const adapter = createFiatAdapter(country, process.env.FIAT_ADAPTER_MODE ?? "mock");
    const result = await adapter.initiatePayout({
      idempotencyKey: input.idempotencyKey,
      countryCode: country,
      assetCode,
      amountMinor,
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
      accountName: input.accountName,
      narration: `Bitajo B2B sandbox ${org.id}`,
    });

    // Sandbox B2B: provider submission + webhook only (org treasury ledger lands with live rails)
    const owner = await this.prisma.orgMember.findFirstOrThrow({
      where: { organizationId: org.id, role: "OWNER" },
    });

    const payout = await this.prisma.payout.create({
      data: {
        userId: owner.userId,
        assetCode,
        amountMinor,
        feeMinor: 0n,
        status: result.status === "submitted" ? "SUBMITTED" : "FAILED",
        provider: result.provider,
        providerRef: result.providerRef,
        countryCode: country,
        idempotencyKey: input.idempotencyKey,
      },
    });

    await this.enqueueWebhook(org.id, "payout.settled", {
      payoutId: payout.id,
      amountMinor: amountMinor.toString(),
      assetCode,
      status: payout.status,
      sandbox: true,
    });

    return {
      payout: {
        id: payout.id,
        status: payout.status,
        amountMinor: payout.amountMinor.toString(),
        assetCode: payout.assetCode,
        providerRef: payout.providerRef,
      },
      duplicate: false,
    };
  }

  async deliverPendingWebhooks(organizationId: string) {
    const endpoints = await this.prisma.webhookEndpoint.findMany({
      where: { organizationId, active: true },
      include: {
        deliveries: {
          where: { status: "PENDING" },
          take: 20,
          orderBy: { createdAt: "asc" },
        },
      },
    });

    const results: Array<{ deliveryId: string; status: string }> = [];
    for (const ep of endpoints) {
      for (const d of ep.deliveries) {
        const body = JSON.stringify(d.payload);
        const signature = signOutboundWebhook(body, ep.secret);
        // Mock delivery — mark delivered with signature computed (no live HTTP in Phase 3 mocks)
        const updated = await this.prisma.outboundWebhookDelivery.update({
          where: { id: d.id },
          data: {
            status: "DELIVERED",
            attempts: { increment: 1 },
            deliveredAt: new Date(),
            lastError: null,
          },
        });
        results.push({
          deliveryId: updated.id,
          status: `${updated.status}:sig=${signature.slice(0, 12)}`,
        });
      }
    }
    return { delivered: results };
  }

  async portalSnapshot(userId: string, organizationId: string) {
    await this.requireOrgMember(userId, organizationId);
    const [org, keys, webhooks, kyb] = await Promise.all([
      this.prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
      this.prisma.apiKey.count({ where: { organizationId, revokedAt: null } }),
      this.prisma.webhookEndpoint.count({ where: { organizationId, active: true } }),
      this.prisma.kybCase.findFirst({
        where: { organizationId },
        orderBy: { createdAt: "desc" },
      }),
    ]);
    return {
      organization: this.serializeOrg(org),
      apiKeyCount: keys,
      webhookCount: webhooks,
      kybStatus: kyb?.status ?? "NOT_STARTED",
      corridors: [HOME_FIAT[org.countryCode as LaunchCountry]],
    };
  }

  private async enqueueWebhook(
    organizationId: string,
    eventType: string,
    payload: Prisma.InputJsonValue,
  ) {
    const endpoints = await this.prisma.webhookEndpoint.findMany({
      where: {
        organizationId,
        active: true,
        OR: [{ events: { has: eventType } }, { events: { has: "*" } }],
      },
    });
    for (const ep of endpoints) {
      await this.prisma.outboundWebhookDelivery.create({
        data: {
          endpointId: ep.id,
          eventType,
          payload,
          status: "PENDING",
        },
      });
    }
  }

  private async authenticateApiKey(rawKey: string) {
    const keyPrefix = rawKey.slice(0, 16);
    const row = await this.prisma.apiKey.findUnique({ where: { keyPrefix } });
    if (!row || row.revokedAt) throw new UnauthorizedException("Invalid API key");
    if (row.keyHash !== hashApiKey(rawKey)) {
      throw new UnauthorizedException("Invalid API key");
    }
    await this.prisma.apiKey.update({
      where: { id: row.id },
      data: { lastUsedAt: new Date() },
    });
    return this.prisma.organization.findUniqueOrThrow({
      where: { id: row.organizationId },
    });
  }

  private serializeOrg(org: {
    id: string;
    name: string;
    countryCode: string;
    sandbox: boolean;
    createdAt: Date;
    kybCases?: Array<{ status: string }>;
  }) {
    return {
      id: org.id,
      name: org.name,
      countryCode: org.countryCode,
      sandbox: org.sandbox,
      createdAt: org.createdAt,
      kybStatus: org.kybCases?.[0]?.status,
    };
  }

  private async requireOrgMember(userId: string, organizationId: string) {
    const member = await this.prisma.orgMember.findUnique({
      where: {
        organizationId_userId: { organizationId, userId },
      },
      include: { organization: true },
    });
    if (!member) throw new NotFoundException("Not a member of this organization");
    return member.organization;
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }
}
