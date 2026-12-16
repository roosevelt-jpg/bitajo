import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { isWorldE164 } from "@bitajo/shared";
import { PrismaService } from "../prisma/prisma.service";
import { NotifyService } from "../common/notify/notify.service";
import { AuditService } from "../common/audit/audit.service";

type Purpose = "SIGNUP" | "COUNTRY_CHANGE" | "ADMIN_CHANGE";

@Injectable()
export class PhoneOtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notify: NotifyService,
    private readonly audit: AuditService,
  ) {}

  async sendSignupOtp(input: { phone: string; email?: string }) {
    const phone = input.phone.trim();
    if (!isWorldE164(phone)) {
      throw new BadRequestException("Phone must be E.164 (+country…)");
    }
    const existing = await this.prisma.user.findUnique({ where: { phone } });
    if (existing) {
      throw new BadRequestException("Phone number already registered");
    }
    return this.issue({
      phone,
      purpose: "SIGNUP",
      notifyEmail: input.email?.trim(),
    });
  }

  async confirmSignupOtp(input: { phone: string; otp: string }) {
    const phone = input.phone.trim();
    const challenge = await this.prisma.phoneOtpChallenge.findFirst({
      where: {
        phone,
        purpose: "SIGNUP",
        verifiedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });
    if (!challenge) throw new NotFoundException("No pending phone OTP");
    if (challenge.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException("OTP expired — request a new one");
    }
    if (this.hash(input.otp.trim()) !== challenge.codeHash) {
      throw new BadRequestException("Invalid OTP");
    }
    const claimToken = randomBytes(24).toString("hex");
    await this.prisma.phoneOtpChallenge.update({
      where: { id: challenge.id },
      data: {
        verifiedAt: new Date(),
        claimTokenHash: this.hash(claimToken),
        claimExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });
    return {
      phone,
      phoneClaimToken: claimToken,
      expiresInSeconds: 1800,
    };
  }

  /** Consume a signup claim token; marks phone verified when user is created. */
  async consumeSignupClaim(phone: string, claimToken: string) {
    const challenge = await this.prisma.phoneOtpChallenge.findFirst({
      where: {
        phone: phone.trim(),
        purpose: "SIGNUP",
        verifiedAt: { not: null },
        claimTokenHash: this.hash(claimToken.trim()),
      },
      orderBy: { createdAt: "desc" },
    });
    if (!challenge?.claimExpiresAt) {
      throw new BadRequestException("Phone OTP verification required");
    }
    if (challenge.claimExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException("Phone verification expired — verify again");
    }
    await this.prisma.phoneOtpChallenge.update({
      where: { id: challenge.id },
      data: { claimTokenHash: null, claimExpiresAt: null },
    });
    return challenge.id;
  }

  async adminChangePhone(input: {
    actorId: string;
    userId: string;
    newPhone: string;
    note: string;
  }) {
    const phone = input.newPhone.trim();
    if (!isWorldE164(phone)) {
      throw new BadRequestException("Phone must be E.164 (+country…)");
    }
    if (!input.note.trim() || input.note.trim().length < 8) {
      throw new BadRequestException(
        "Admin note required (identity verification reference)",
      );
    }
    const taken = await this.prisma.user.findFirst({
      where: { phone, NOT: { id: input.userId } },
    });
    if (taken) throw new BadRequestException("Phone already in use");
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
    });
    if (!user) throw new NotFoundException("User not found");
    const updated = await this.prisma.user.update({
      where: { id: input.userId },
      data: { phone, phoneVerifiedAt: new Date() },
      select: { id: true, email: true, phone: true, phoneVerifiedAt: true },
    });
    await this.audit.record({
      actorId: input.actorId,
      action: "ops.phone.change",
      entityType: "user",
      entityId: input.userId,
      metadata: {
        from: user.phone,
        to: phone,
        note: input.note.trim(),
      },
    });
    await this.notify.sendActivity({
      to: user.email,
      kind: "security",
      subject: "Sawa phone number updated",
      html: this.notify.brandedShell({
        headline: "Phone number updated",
        bodyHtml: `<p>An admin updated your Sawa phone after identity verification.</p>
<p>New number ends in <b>${phone.slice(-4)}</b>.</p>
<p>If you did not request this, contact support immediately.</p>`,
        ctaLabel: "Open Security",
        ctaHref: "https://sawamoney.com/security",
      }),
    });
    return updated;
  }

  private async issue(input: {
    phone: string;
    purpose: Purpose;
    notifyEmail?: string;
    userId?: string;
  }) {
    const otp = String(randomInt(100000, 999999));
    await this.prisma.phoneOtpChallenge.create({
      data: {
        phone: input.phone,
        purpose: input.purpose,
        codeHash: this.hash(otp),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        userId: input.userId,
      },
    });

    if (input.notifyEmail) {
      await this.notify.sendActivity({
        to: input.notifyEmail,
        kind: "security",
        subject: "Sawa phone verification code",
        html: this.notify.brandedShell({
          headline: "Verify your phone",
          bodyHtml: `<p>Your Sawa phone code for <b>${input.phone}</b> is:</p>
<p style="font-size:28px;font-weight:800;letter-spacing:0.18em">${otp}</p>
<p>Expires in 15 minutes.</p>`,
        }),
      });
    }

    // Optional SMS gateway when configured.
    const smsUrl = process.env.SMS_WEBHOOK_URL;
    if (smsUrl) {
      try {
        await fetch(smsUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: input.phone,
            body: `Sawa code: ${otp}`,
          }),
        });
      } catch {
        /* email fallback already sent when available */
      }
    }

    return {
      phone: input.phone,
      sent: true,
      channel: smsUrl ? "sms" : input.notifyEmail ? "email" : "log",
      otpPreview: process.env.NODE_ENV === "production" ? undefined : otp,
      message: smsUrl
        ? "OTP sent by SMS"
        : input.notifyEmail
          ? "OTP sent to your email (SMS gateway not configured)"
          : "OTP issued",
    };
  }

  private hash(value: string) {
    return createHash("sha256").update(value).digest("hex");
  }
}
