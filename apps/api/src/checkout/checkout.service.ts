import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { AssetCode, LaunchCountry } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import { FeatureFlagsService } from "../common/feature-flags/feature-flags.service";
import { AuditService } from "../common/audit/audit.service";
import { buildCheckoutLegs, resourceDedupeStatus } from "../domain/money-rails";

const CHECKOUT_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class CheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AuditService,
  ) {}

  async createSession(input: {
    merchantUserId: string;
    organizationId?: string;
    assetCode: string;
    amountMinor: string;
    description?: string;
    successUrl?: string;
    cancelUrl?: string;
    idempotencyKey: string;
  }) {
    const merchant = await this.requireUser(input.merchantUserId);
    await this.flags.assertEnabled(
      "checkout.merchant",
      merchant.countryCode as LaunchCountry,
    );

    const existing = await this.prisma.checkoutSession.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    const dedupe = resourceDedupeStatus(existing);
    if (dedupe.duplicate && existing) {
      return {
        session: this.serialize(existing),
        widgetUrl: `/checkout/${existing.id}`,
        duplicate: true,
      };
    }

    const amountMinor = BigInt(input.amountMinor);
    if (amountMinor <= 0n) throw new BadRequestException("Invalid amount");
    const assetCode = input.assetCode as AssetCode;
    if (!["NGN", "GHS", "USD", "USDT", "USDC"].includes(assetCode)) {
      throw new BadRequestException("Unsupported checkout asset");
    }

    if (input.organizationId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: input.organizationId },
      });
      if (!org) throw new NotFoundException("Organization not found");
    }

    const session = await this.prisma.checkoutSession.create({
      data: {
        organizationId: input.organizationId,
        merchantUserId: input.merchantUserId,
        assetCode,
        amountMinor,
        description: input.description,
        successUrl: input.successUrl,
        cancelUrl: input.cancelUrl,
        idempotencyKey: input.idempotencyKey,
        expiresAt: new Date(Date.now() + CHECKOUT_TTL_MS),
        status: "OPEN",
      },
    });

    await this.audit.record({
      actorId: input.merchantUserId,
      action: "checkout.create",
      entityType: "checkout_session",
      entityId: session.id,
      metadata: { amountMinor: amountMinor.toString(), assetCode },
    });

    return {
      session: this.serialize(session),
      widgetUrl: `/checkout/${session.id}`,
      duplicate: false,
    };
  }

  async getSession(sessionId: string) {
    const session = await this.prisma.checkoutSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) throw new NotFoundException("Checkout session not found");
    if (session.status === "OPEN" && session.expiresAt.getTime() <= Date.now()) {
      const expired = await this.prisma.checkoutSession.update({
        where: { id: session.id },
        data: { status: "EXPIRED" },
      });
      return { session: this.serialize(expired) };
    }
    return { session: this.serialize(session) };
  }

  async pay(input: { sessionId: string; payerUserId: string }) {
    const payer = await this.requireUser(input.payerUserId);
    await this.flags.assertEnabled(
      "checkout.merchant",
      payer.countryCode as LaunchCountry,
    );

    const session = await this.prisma.checkoutSession.findUnique({
      where: { id: input.sessionId },
    });
    if (!session) throw new NotFoundException("Checkout session not found");
    if (session.status !== "OPEN") {
      throw new BadRequestException(`Session is ${session.status}`);
    }
    if (session.expiresAt.getTime() <= Date.now()) {
      await this.prisma.checkoutSession.update({
        where: { id: session.id },
        data: { status: "EXPIRED" },
      });
      throw new BadRequestException("Checkout session expired");
    }
    if (!session.merchantUserId) {
      throw new BadRequestException("Merchant user required for wallet checkout");
    }
    if (session.merchantUserId === input.payerUserId) {
      throw new BadRequestException("Cannot pay your own checkout");
    }

    const assetCode = session.assetCode as AssetCode;
    const wallet = await this.prisma.wallet.findUnique({
      where: {
        userId_assetCode: { userId: input.payerUserId, assetCode },
      },
    });
    if (!wallet || wallet.availableMinor < session.amountMinor) {
      throw new BadRequestException("Insufficient balance");
    }

    await this.ensureUserLiability(session.merchantUserId, assetCode);
    const payerLiability = await this.ledger.requireUserLiability(
      input.payerUserId,
      assetCode,
    );
    const merchantLiability = await this.ledger.requireUserLiability(
      session.merchantUserId,
      assetCode,
    );
    const lines = buildCheckoutLegs({
      payerLiabilityAccountId: payerLiability.id,
      merchantLiabilityAccountId: merchantLiability.id,
      amountMinor: session.amountMinor,
      assetCode,
    });

    const journal = await this.ledger.postJournal({
      idempotencyKey: `checkout-pay:${session.idempotencyKey}`,
      memo: session.description ?? "Checkout payment",
      referenceType: "checkout_session",
      referenceId: session.id,
      actorId: input.payerUserId,
      lines,
      walletDeltas: [
        {
          userId: input.payerUserId,
          assetCode,
          deltaAvailable: -session.amountMinor,
        },
        {
          userId: session.merchantUserId,
          assetCode,
          deltaAvailable: session.amountMinor,
        },
      ],
    });

    const paid = await this.prisma.checkoutSession.update({
      where: { id: session.id },
      data: {
        status: "PAID",
        payerUserId: input.payerUserId,
        journalEntryId: journal.id,
        paidAt: new Date(),
      },
    });

    await this.audit.record({
      actorId: input.payerUserId,
      action: "checkout.paid",
      entityType: "checkout_session",
      entityId: paid.id,
      metadata: {
        amountMinor: session.amountMinor.toString(),
        assetCode,
        merchantUserId: session.merchantUserId,
      },
    });

    return { session: this.serialize(paid) };
  }

  private async ensureUserLiability(userId: string, assetCode: AssetCode) {
    const existing = await this.prisma.ledgerAccount.findFirst({
      where: { userId, assetCode, accountType: "USER_LIABILITY" },
    });
    if (existing) return existing;
    const user = await this.requireUser(userId);
    await this.prisma.wallet.upsert({
      where: { userId_assetCode: { userId, assetCode } },
      create: { userId, assetCode },
      update: {},
    });
    return this.prisma.ledgerAccount.create({
      data: {
        userId,
        code: `user:${user.email.toLowerCase()}:${assetCode}`,
        name: `User ${assetCode} liability`,
        assetCode,
        accountType: "USER_LIABILITY",
      },
    });
  }

  /** Production-ready embeddable widget — merchants include via script tag. */
  embedScript(): string {
    const webOrigin =
      process.env.CORS_ORIGIN?.split(",")[0]?.trim() ||
      process.env.PUBLIC_WEB_URL?.trim() ||
      "https://sawamoney.com";
    const apiOrigin =
      process.env.PUBLIC_API_URL?.trim() ||
      "https://api.sawamoney.com";
    return `/*! Sawa Checkout Embed v2 */
(function (w, d) {
  var API = ${JSON.stringify(apiOrigin)};
  var WEB = ${JSON.stringify(webOrigin)};
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function money(minor, asset) {
    var n = Number(minor || 0) / 100;
    return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + esc(asset || '');
  }
  function shell(html) {
    return '<div class="sawa-ck" style="font-family:Manrope,system-ui,sans-serif;padding:1.15rem 1.25rem;border:1px solid #dfe3ef;border-radius:16px;background:#fff;color:#0b0d17;box-shadow:0 18px 40px rgb(11 13 23 / .08);max-width:420px">' + html + '</div>';
  }
  function mount(el, sessionId) {
    el.innerHTML = shell('<div style="color:#5b647a">Loading Sawa checkout…</div>');
    fetch(API + '/v1/checkout/sessions/' + encodeURIComponent(sessionId), { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('session'); return r.json(); })
      .then(function (data) {
        var s = data.session || data;
        var status = String(s.status || 'OPEN').toUpperCase();
        var payHref = WEB + '/checkout/' + encodeURIComponent(sessionId);
        var cta = status === 'OPEN'
          ? '<a href="' + payHref + '" style="display:inline-block;background:#d6ff3c;color:#0b0d17;text-decoration:none;padding:.7rem 1.1rem;border-radius:999px;font-weight:800">Pay with Sawa</a>'
          : '<span style="display:inline-block;background:#eef0f7;color:#5b647a;padding:.7rem 1.1rem;border-radius:999px;font-weight:700">' + esc(status) + '</span>';
        el.innerHTML = shell(
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:.55rem">'
          + '<span style="display:inline-grid;place-items:center;width:22px;height:22px;border-radius:6px;background:#2433ff;color:#fff;font:800 11px/1 Manrope,system-ui">S</span>'
          + '<strong style="letter-spacing:-.02em">Sawa Checkout</strong></div>'
          + '<div style="font-size:1.45rem;font-weight:800;letter-spacing:-.03em">' + money(s.amountMinor, s.assetCode) + '</div>'
          + '<div style="color:#5b647a;margin:.45rem 0 1rem;font-size:.95rem">' + esc(s.description || 'Payment') + ' · ' + esc(status) + '</div>'
          + cta
        );
      })
      .catch(function () {
        el.innerHTML = shell('<div style="color:#c62828;font-weight:600">Checkout failed to load</div>');
      });
  }
  function createSession(input) {
    if (!input || !input.apiKey) return Promise.reject(new Error('apiKey required'));
    return fetch(API + '/v1/business/sandbox/checkout/sessions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + input.apiKey
      },
      body: JSON.stringify({
        assetCode: input.assetCode,
        amountMinor: String(input.amountMinor),
        description: input.description,
        successUrl: input.successUrl,
        cancelUrl: input.cancelUrl,
        idempotencyKey: input.idempotencyKey || ('ck_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10))
      })
    }).then(function (r) { return r.json().then(function (body) {
      if (!r.ok) throw new Error((body && body.message) || 'Create failed');
      return body;
    }); });
  }
  w.SawaCheckout = {
    version: '2',
    apiBase: API,
    webBase: WEB,
    mount: function (selector, sessionId) {
      var el = typeof selector === 'string' ? d.querySelector(selector) : selector;
      if (!el || !sessionId) throw new Error('SawaCheckout.mount(el, sessionId) required');
      mount(el, sessionId);
    },
    createSession: createSession,
    open: function (sessionId) {
      w.location.href = WEB + '/checkout/' + encodeURIComponent(sessionId);
    }
  };
  d.querySelectorAll('[data-sawa-checkout]').forEach(function (node) {
    var sid = node.getAttribute('data-sawa-checkout');
    if (sid) mount(node, sid);
  });
})(window, document);
`;
  }

  private serialize(s: {
    id: string;
    organizationId: string | null;
    merchantUserId: string | null;
    payerUserId: string | null;
    assetCode: string;
    amountMinor: bigint;
    status: string;
    description: string | null;
    successUrl: string | null;
    cancelUrl: string | null;
    expiresAt: Date;
    paidAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: s.id,
      organizationId: s.organizationId,
      merchantUserId: s.merchantUserId,
      payerUserId: s.payerUserId,
      assetCode: s.assetCode,
      amountMinor: s.amountMinor.toString(),
      status: s.status,
      description: s.description,
      successUrl: s.successUrl,
      cancelUrl: s.cancelUrl,
      expiresAt: s.expiresAt,
      paidAt: s.paidAt,
      createdAt: s.createdAt,
    };
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }
}
