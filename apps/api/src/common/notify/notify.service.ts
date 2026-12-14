import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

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

    if (!key) {
      this.logger.log(
        `[notify:queued] ${input.kind} → ${input.to} · ${input.subject}`,
      );
      return { queued: true, provider: "log" as const };
    }

    try {
      const res = await fetch("https://api.resend.com/emails", {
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
          text: input.text,
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        this.logger.error(`Resend failed ${res.status}: ${body}`);
        return { queued: false, provider: "resend" as const, error: body };
      }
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
    const logo = `${origin}/cms-media/seed/logo_mark.svg`;
    const cta =
      opts.ctaLabel && opts.ctaHref
        ? `<p style="margin:28px 0 8px"><a href="${opts.ctaHref}" style="display:inline-block;background:linear-gradient(120deg,#2433ff,#5b6cff 50%,#9bff4a);color:#fff;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:999px">${opts.ctaLabel}</a></p>`
        : "";
    return `<!doctype html><html><body style="margin:0;background:#eef0f7;font-family:Manrope,Segoe UI,Arial,sans-serif;color:#0b0d17">
      <table width="100%" style="padding:24px 12px"><tr><td align="center">
      <table width="100%" style="max-width:560px;background:#fff;border-radius:20px;overflow:hidden;border:1px solid #dfe3ef">
        <tr><td style="background:#2433ff;padding:22px 28px">
          <img src="${logo}" width="120" alt="Sawa" style="display:block;border:0;max-width:140px;height:auto"/>
        </td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 12px;font-size:24px">${opts.headline}</h1>
          <div style="font-size:15px;line-height:1.55;color:#5b6178">${opts.bodyHtml}</div>
          ${cta}
          <p style="margin:28px 0 0;font-size:12px;color:#8a91a8">Sawa account activity · support@sawamoney.com</p>
        </td></tr>
      </table></td></tr></table></body></html>`;
  }
}
