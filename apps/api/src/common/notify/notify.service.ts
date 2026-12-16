import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { asHttpResponse } from "../http-response";

export type NotifyKind =
  | "login"
  | "new_device"
  | "ip_change"
  | "device_verify"
  | "transfer"
  | "convert"
  | "deposit"
  | "withdrawal"
  | "promo"
  | "security"
  | "generic";

type NotifyInput = {
  to: string;
  kind: NotifyKind;
  subject: string;
  html: string;
  text?: string;
};

/**
 * Branded activity mailer.
 * Uses RESEND_API_KEY when set; otherwise logs (dev / no-secret environments).
 */
@Injectable()
export class NotifyService {
  private readonly logger = new Logger(NotifyService.name);

  constructor(private readonly config: ConfigService) {}

  async sendActivity(input: NotifyInput) {
    const from =
      this.config.get<string>("NOTIFY_FROM") ??
      "Sawa <noreply@sawamoney.com>";
    const key = this.config.get<string>("RESEND_API_KEY");
    if (!input.html.includes("The Sawa Team")) {
      input = { ...input, html: `${input.html}<p>The Sawa Team</p>` };
    }

    if (!key) {
      this.logger.log(
        `[notify:queued] ${input.kind} → ${input.to} · ${input.subject}`,
      );
      return { queued: true, provider: "log" as const };
    }

    try {
      const res = asHttpResponse(
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [input.to],
            subject: input.subject,
            html: input.html,
            text: input.text ? `${input.text}\n\nThe Sawa Team` : "The Sawa Team",
          }),
        }),
      );
      if (!res.ok) {
        const body = await res.text();
        this.logger.error(`Resend failed ${res.status}: ${body}`);
        return { queued: false, provider: "resend" as const, error: body };
      }
      const accepted = (await res.json().catch(() => ({}))) as { id?: string };
      this.logger.log(
        `Resend accepted ${input.kind}${accepted.id ? ` id=${accepted.id}` : ""}`,
      );
      return { queued: true, provider: "resend" as const };
    } catch (err) {
      this.logger.error(`Notify send failed: ${(err as Error).message}`);
      return { queued: false, provider: "resend" as const, error: (err as Error).message };
    }
  }

  brandedShell(opts: {
    headline: string;
    bodyHtml: string;
    ctaLabel?: string;
    ctaHref?: string;
    origin?: string;
  }) {
    const origin = (opts.origin ?? "https://sawamoney.com").replace(/\/$/, "");
    const logo = `${origin}/icon-192.png`;
    const cta =
      opts.ctaLabel && opts.ctaHref
        ? `<p style="margin:28px 0 8px"><a href="${opts.ctaHref}" style="display:inline-block;background:#d6ff3c;color:#0b0d17;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:999px">${opts.ctaLabel}</a></p>`
        : "";
    return `<!doctype html><html><body style="margin:0;background:#eef0f7;font-family:Manrope,Segoe UI,Arial,sans-serif;color:#0b0d17">
      <table width="100%" style="padding:24px 12px"><tr><td align="center">
      <table width="100%" style="max-width:560px;background:#fff;border-radius:20px;overflow:hidden;border:1px solid #dfe3ef">
        <tr><td style="background:#2433ff;padding:22px 28px">
          <table role="presentation" cellspacing="0" cellpadding="0"><tr>
            <td style="padding-right:12px"><img src="${logo}" width="40" height="40" alt="Sawa" style="display:block;border:0"/></td>
            <td style="color:#fff;font-size:28px;font-weight:800;letter-spacing:-0.04em">sawa</td>
          </tr></table>
          <div style="height:4px;background:#d6ff3c;margin-top:16px;border-radius:999px"></div>
        </td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 12px;font-size:24px">${opts.headline}</h1>
          <div style="font-size:15px;line-height:1.55;color:#5b6178">${opts.bodyHtml}</div>
          ${cta}
          <p style="margin:28px 0 0;font-size:14px;color:#0b0d17">The Sawa Team</p>
          <p style="margin:8px 0 0;font-size:12px;color:#8a91a8">Sawa · <a href="mailto:support@sawamoney.com" style="color:#2433ff">support@sawamoney.com</a></p>
        </td></tr>
      </table></td></tr></table></body></html>`;
  }

  async sendAccountCreated(to: string) {
    return this.sendActivity({
      to,
      kind: "generic",
      subject: "Your Sawa account is ready",
      html: this.brandedShell({
        headline: "Welcome to Sawa",
        bodyHtml:
          "<p>Your account is open. Confirm your email, then you can hold dollars, crypto, and local cash in one wallet.</p>",
        ctaLabel: "Open Sawa",
        ctaHref: "https://sawamoney.com/home",
      }),
      text: "Your Sawa account is ready. Confirm your email, then open https://sawamoney.com/home",
    });
  }

  async sendVerification(to: string, link: string) {
    return this.sendActivity({
      to,
      kind: "security",
      subject: "Confirm your Sawa email",
      html: this.brandedShell({
        headline: "Confirm your email",
        bodyHtml:
          "<p>Tap the button to confirm this email address and finish setting up your Sawa account. This email has a link, not a code. The link expires in 24 hours. If you do not see this message, check your spam folder.</p>",
        ctaLabel: "Confirm email",
        ctaHref: link,
      }),
      text: `Confirm your Sawa email with this link. This message does not include a code: ${link}`,
    });
  }

  async sendPasswordReset(to: string, link: string) {
    return this.sendActivity({
      to,
      kind: "security",
      subject: "Reset your Sawa password",
      html: this.brandedShell({
        headline: "Reset your password",
        bodyHtml:
          "<p>We received a request to reset the password for this Sawa account. If this was you, choose a new password with the button below. If you did not ask for this, you can ignore this email.</p>",
        ctaLabel: "Reset password",
        ctaHref: link,
      }),
      text: `Reset your Sawa password: ${link}`,
    });
  }

  async sendLoginAlert(to: string, detail: { when: string; ip?: string; device?: string }) {
    const esc = (value: string) =>
      value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    const bits = [
      `<li><b>When:</b> ${esc(detail.when)}</li>`,
      detail.device ? `<li><b>Device:</b> ${esc(detail.device)}</li>` : "",
      detail.ip ? `<li><b>IP:</b> ${esc(detail.ip)}</li>` : "",
    ].join("");
    return this.sendActivity({
      to,
      kind: "login",
      subject: "Sawa sign-in alert",
      html: this.brandedShell({
        headline: "Successful sign-in",
        bodyHtml: `<p>We recorded a successful sign-in to your Sawa account.</p><ul>${bits}</ul><p>If this was not you, reset your password and review Security.</p>`,
        ctaLabel: "Security settings",
        ctaHref: "https://sawamoney.com/security",
      }),
      text: `Sawa sign-in at ${detail.when}${detail.ip ? ` from ${detail.ip}` : ""}`,
    });
  }
}
