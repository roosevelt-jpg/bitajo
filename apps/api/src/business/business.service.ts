import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { randomBytes } from "node:crypto";
import {
  HOME_FIAT,
  isExpansionCountry,
  isLaunchCountry,
  type ExpansionCountry,
  type LaunchCountry,
} from "@bitajo/shared";
import {
  createBillerAdapter,
  createCryptoQuoteAdapter,
  createExpansionCorridorAdapter,
  createFiatAdapter,
} from "@bitajo/partners";
import type { Prisma } from "@bitajo/db";
import { PrismaService } from "../prisma/prisma.service";
import { asHttpResponse } from "../common/http-response";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import { resourceDedupeStatus, signOutboundWebhook } from "../domain/money-rails";
import {
  businessCountryHomeFiat,
  b2bSandboxOnly,
  hashBusinessApiKey,
  isBusinessOrgCountry,
  parseBusinessApiKey,
} from "../domain/business-api";
import { LedgerService } from "../ledger/ledger.service";
import { buildPayoutLegs } from "../domain/money-rails";

function hashApiKey(raw: string): string {
  return hashBusinessApiKey(raw);
}

@Injectable()
export class BusinessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
    private readonly ledger: LedgerService,
  ) {}

  async createOrganization(input: {
    userId: string;
    name: string;
    countryCode: string;
    sandbox?: boolean;
  }) {
    await this.flags.assertEnabled("b2b.api");
    const user = await this.requireUser(input.userId);
    if (!isBusinessOrgCountry(input.countryCode)) {
      throw new BadRequestException(
        "Organization country must be NG, GH, KE, ZA, UG, or RW",
      );
    }

    const org = await this.prisma.organization.create({
      data: {
        name: input.name,
        countryCode: input.countryCode,
        sandbox: input.sandbox ?? false,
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

  /** Live B2B payout. Sandbox keys must use /business/sandbox/payouts. */
  async livePayout(input: {
    apiKey: string;
    amountMinor: string;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    idempotencyKey: string;
  }) {
    const parsed = parseBusinessApiKey(input.apiKey);
    if (!parsed.ok || parsed.sandbox) {
      throw new UnauthorizedException("Live payouts require a live API key");
    }
    return this.sandboxPayout(input);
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
    if (!org.sandbox && b2bSandboxOnly()) {
      throw new BadRequestException(
        "Live org treasury is gated by B2B_SANDBOX_ONLY — set B2B_SANDBOX_ONLY=false on the host to allow live payouts",
      );
    }
    if (!org.sandbox) {
      const kyb = await this.prisma.kybCase.findFirst({
        where: { organizationId: org.id },
        orderBy: { createdAt: "desc" },
      });
      if (kyb?.status !== "APPROVED") {
        throw new BadRequestException("KYB approval required for live org payouts");
      }
    }

    if (!isBusinessOrgCountry(org.countryCode)) {
      throw new BadRequestException("Unsupported organization country");
    }
    const country = org.countryCode;
    const assetCode = isLaunchCountry(country)
      ? HOME_FIAT[country as LaunchCountry]
      : businessCountryHomeFiat(country);
    if (isLaunchCountry(country)) {
      await this.flags.assertEnabled(
        country === "NG" ? "payouts.ngn" : "payouts.ghs",
        country,
      );
    }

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

    let provider = "sandbox-mock";
    let providerRef = `sbx_${input.idempotencyKey.slice(0, 24)}`;
    let submitted = true;
    if (!org.sandbox && isLaunchCountry(country)) {
      const adapter = createFiatAdapter(country, process.env.FIAT_ADAPTER_MODE);
      const result = await adapter.initiatePayout({
        idempotencyKey: input.idempotencyKey,
        countryCode: country,
        assetCode: assetCode as "NGN" | "GHS",
        amountMinor,
        bankCode: input.bankCode,
        accountNumber: input.accountNumber,
        accountName: input.accountName,
        narration: `Sawa B2B live ${org.id}`,
      });
      provider = result.provider;
      providerRef = result.providerRef;
      submitted = result.status === "submitted";
    } else if (!org.sandbox && isExpansionCountry(country)) {
      const corridorFlag =
        country === "KE"
          ? "corridor.kes"
          : country === "ZA"
            ? "corridor.zar"
            : country === "UG"
              ? "corridor.ugx"
              : "corridor.rwf";
      await this.flags.assertEnabled(corridorFlag);
      const adapter = createExpansionCorridorAdapter(
        country as ExpansionCountry,
        process.env.EXPANSION_ADAPTER_MODE,
      );
      const result = await adapter.initiatePayout({
        idempotencyKey: input.idempotencyKey,
        countryCode: country as ExpansionCountry,
        assetCode: assetCode as "KES" | "ZAR" | "UGX" | "RWF",
        amountMinor,
        bankCode: input.bankCode,
        accountNumber: input.accountNumber,
        accountName: input.accountName,
        narration: `Sawa B2B ${org.id}`,
      });
      provider = result.provider;
      providerRef = result.providerRef;
      submitted = result.status === "submitted";
    }

    const owner = await this.prisma.orgMember.findFirstOrThrow({
      where: { organizationId: org.id, role: "OWNER" },
    });

    let journalEntryId: string | undefined;
    if (!org.sandbox) {
      await this.ledger.ensureSystemAccounts();
      const wallet = await this.prisma.wallet.findUnique({
        where: {
          userId_assetCode: { userId: owner.userId, assetCode: assetCode as never },
        },
      });
      if (!wallet || wallet.availableMinor < amountMinor) {
        throw new BadRequestException("Insufficient org treasury balance");
      }
      const userAccount = await this.ledger.requireUserLiability(
        owner.userId,
        assetCode as never,
      );
      const clearing = await this.ledger.requireSystemAccount(
        `house:clearing:${assetCode === "USD" ? "USD" : assetCode}`,
      );
      const fees = await this.ledger.requireSystemAccount(
        `house:fees:${assetCode === "USD" ? "USD" : assetCode}`,
      );
      const lines = buildPayoutLegs({
        clearingAccountId: clearing.id,
        userLiabilityAccountId: userAccount.id,
        feeRevenueAccountId: fees.id,
        amountMinor,
        feeMinor: 0n,
        assetCode: assetCode as never,
      });
      const journal = await this.ledger.postJournal({
        idempotencyKey: `b2b-payout:${input.idempotencyKey}`,
        memo: `B2B live payout ${org.id}`,
        referenceType: "payout",
        actorId: owner.userId,
        lines,
        walletDeltas: [
          {
            userId: owner.userId,
            assetCode: assetCode as never,
            deltaAvailable: -amountMinor,
          },
        ],
      });
      journalEntryId = journal.id;
    }

    const payout = await this.prisma.payout.create({
      data: {
        userId: owner.userId,
        assetCode,
        amountMinor,
        feeMinor: 0n,
        status: submitted ? "SUBMITTED" : "FAILED",
        provider,
        providerRef,
        countryCode: country,
        idempotencyKey: input.idempotencyKey,
        journalEntryId,
      },
    });

    await this.enqueueWebhook(org.id, "payout.settled", {
      payoutId: payout.id,
      amountMinor: amountMinor.toString(),
      assetCode,
      status: payout.status,
      sandbox: org.sandbox,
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
        let status: "DELIVERED" | "FAILED" = "DELIVERED";
        let lastError: string | null = null;
        try {
          const res = asHttpResponse(
            await fetch(ep.url, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Sawa-Signature": `sha256=${signature}`,
                "X-Sawa-Event": d.eventType,
              },
              body,
              signal: AbortSignal.timeout(10_000),
            }),
          );
          if (!res.ok) {
            status = "FAILED";
            lastError = `HTTP ${res.status}`;
          }
        } catch (err) {
          status = "FAILED";
          lastError = err instanceof Error ? err.message : "delivery failed";
        }
        const updated = await this.prisma.outboundWebhookDelivery.update({
          where: { id: d.id },
          data: {
            status,
            attempts: { increment: 1 },
            deliveredAt: status === "DELIVERED" ? new Date() : null,
            lastError,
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

  /** Resolve org + owner user for API-key authenticated merchant calls. */
  async resolveApiKeyMerchant(apiKey: string) {
    await this.flags.assertEnabled("b2b.api");
    const org = await this.authenticateApiKey(apiKey);
    const owner = await this.prisma.orgMember.findFirstOrThrow({
      where: { organizationId: org.id, role: "OWNER" },
    });
    return {
      organizationId: org.id,
      userId: owner.userId,
      sandbox: org.sandbox,
      countryCode: org.countryCode,
    };
  }

  async sandboxWallet(apiKey: string) {
    const org = await this.authenticateApiKey(apiKey);
    const owner = await this.prisma.orgMember.findFirstOrThrow({
      where: { organizationId: org.id, role: "OWNER" },
    });
    const wallets = await this.prisma.wallet.findMany({
      where: { userId: owner.userId },
    });
    return {
      organizationId: org.id,
      sandbox: org.sandbox,
      wallets: wallets.map((w) => ({
        assetCode: w.assetCode,
        availableMinor: w.availableMinor.toString(),
        heldMinor: w.heldMinor.toString(),
      })),
    };
  }

  async sandboxCards(apiKey: string) {
    const org = await this.authenticateApiKey(apiKey);
    const owner = await this.prisma.orgMember.findFirstOrThrow({
      where: { organizationId: org.id, role: "OWNER" },
    });
    const cards = await this.prisma.virtualCard.findMany({
      where: { userId: owner.userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    return {
      organizationId: org.id,
      items: cards.map((c) => ({
        id: c.id,
        last4: c.last4,
        status: c.status,
        currency: c.currency,
        provider: c.provider,
      })),
    };
  }

  async sandboxBillsCatalog(apiKey: string) {
    const org = await this.authenticateApiKey(apiKey);
    const country = org.countryCode as LaunchCountry;
    const adapter = createBillerAdapter(process.env.BILLER_ADAPTER_MODE);
    const billers = await adapter.listBillers(country);
    return {
      organizationId: org.id,
      countryCode: country,
      billers: billers.map((b) => ({
        billerId: b.billerId,
        name: b.name,
        category: b.category,
        assetCode: b.assetCode,
      })),
    };
  }

  async sandboxCryptoQuote(input: {
    apiKey: string;
    pair: string;
    side: "buy" | "sell";
    amountMinor: string;
  }) {
    const org = await this.authenticateApiKey(input.apiKey);
    const amount = BigInt(input.amountMinor);
    if (amount <= 0n) throw new BadRequestException("Invalid amount");
    const pair = input.pair.trim().toUpperCase().replace("_", "/");
    const quotes = createCryptoQuoteAdapter(process.env.CRYPTO_QUOTE_ADAPTER_MODE);
    let rateScaled: bigint;
    let provider: string;
    try {
      const quote = await quotes.getRate(pair as never);
      rateScaled = quote.rateScaled;
      provider = quote.provider;
    } catch (err) {
      throw new BadRequestException(
        err instanceof Error ? err.message : "Crypto quote unavailable",
      );
    }
    return {
      pair,
      side: input.side,
      amountMinor: amount.toString(),
      rateScaled: rateScaled.toString(),
      rateProvider: provider,
      expiresAt: new Date(Date.now() + 30_000).toISOString(),
      sandbox: org.sandbox,
      note: org.sandbox
        ? "Indicative sandbox quote"
        : "Live quote — execute via convert accept after consumer quote lock",
    };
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
