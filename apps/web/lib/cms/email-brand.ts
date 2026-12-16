/** Shared Sawa branded HTML email shell (logo + cobalt header). */

export const BITAJO_BRAND = {
  name: "Sawa",
  primary: "#2433ff",
  ink: "#0b0d17",
  muted: "#5b6178",
  lime: "#d6ff3c",
  logoPath: "/icon-192.png",
  supportEmail: "support@sawamoney.com",
};

export type BrandedEmailInput = {
  previewText: string;
  headline: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaHref?: string;
  /** Absolute origin for logo/links when sending for real. */
  origin?: string;
};

export function brandedEmailHtml(input: BrandedEmailInput): string {
  const origin = (input.origin ?? "https://sawamoney.com").replace(/\/$/, "");
  const logo = `${origin}${BITAJO_BRAND.logoPath}`;
  const cta =
    input.ctaLabel && input.ctaHref
      ? `<p style="margin:28px 0 8px">
          <a href="${escapeAttr(input.ctaHref)}"
             style="display:inline-block;background:#d6ff3c;color:#0b0d17;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:999px">
            ${escapeHtml(input.ctaLabel)}
          </a>
        </p>`
      : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width"/>
  <title>${escapeHtml(input.headline)}</title>
  <style>
    .preheader{display:none!important;visibility:hidden;opacity:0;color:transparent;height:0;width:0;overflow:hidden}
  </style>
</head>
<body style="margin:0;padding:0;background:#eef0f7;font-family:Manrope,Segoe UI,Arial,sans-serif;color:${BITAJO_BRAND.ink}">
  <span class="preheader">${escapeHtml(input.previewText)}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef0f7;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:560px;background:#fff;border-radius:20px;overflow:hidden;border:1px solid #dfe3ef">
        <tr>
          <td style="background:${BITAJO_BRAND.primary};padding:22px 28px">
            <table role="presentation" cellspacing="0" cellpadding="0"><tr>
              <td style="padding-right:12px"><img src="${escapeAttr(logo)}" width="40" height="40" alt="Sawa" style="display:block;border:0"/></td>
              <td style="color:#fff;font-size:28px;font-weight:800;letter-spacing:-0.04em">sawa</td>
            </tr></table>
          </td>
        </tr>
        <tr>
          <td style="padding:28px">
            <h1 style="margin:0 0 12px;font-size:24px;letter-spacing:-0.02em">${escapeHtml(input.headline)}</h1>
            <div style="font-size:15px;line-height:1.55;color:${BITAJO_BRAND.muted}">${input.bodyHtml}</div>
            ${cta}
            <p style="margin:28px 0 0;font-size:14px;color:${BITAJO_BRAND.ink}">The Sawa Team</p>
            <p style="margin:8px 0 0;font-size:12px;color:#8a91a8">
              You’re receiving this because of activity on your Sawa account.
              Questions? <a href="mailto:${BITAJO_BRAND.supportEmail}" style="color:${BITAJO_BRAND.primary}">${BITAJO_BRAND.supportEmail}</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(s: string) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

export type ActivityEmailKind =
  | "login"
  | "account_created"
  | "email_verify"
  | "password_reset"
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

export function activityEmailCopy(
  kind: ActivityEmailKind,
  detail: Record<string, string | number | boolean | undefined>,
): { subject: string; headline: string; previewText: string; bodyHtml: string; ctaLabel?: string; ctaHref?: string } {
  const when = String(detail.when ?? new Date().toLocaleString());
  const ip = detail.ip ? String(detail.ip) : undefined;
  const device = detail.device ? String(detail.device) : undefined;

  switch (kind) {
    case "new_device":
      return {
        subject: "New device signed in to Sawa",
        headline: "New device detected",
        previewText: "A new device just accessed your account.",
        bodyHtml: `<p>We noticed a sign-in from a device we don’t recognise.</p>
          <ul>
            <li><b>When:</b> ${escapeHtml(when)}</li>
            ${device ? `<li><b>Device:</b> ${escapeHtml(device)}</li>` : ""}
            ${ip ? `<li><b>IP:</b> ${escapeHtml(ip)}</li>` : ""}
          </ul>
          <p>If this was you, you’re all set. If not, secure your account now.</p>`,
        ctaLabel: "Review security",
        ctaHref: `${String(detail.origin ?? "https://sawamoney.com")}/security`,
      };
    case "ip_change":
      return {
        subject: "Unusual IP on your Sawa account",
        headline: "Sign-in from a new location",
        previewText: "Your account was accessed from a new IP address.",
        bodyHtml: `<p>Your trusted device signed in from a new IP.</p>
          <ul>
            <li><b>When:</b> ${escapeHtml(when)}</li>
            ${ip ? `<li><b>New IP:</b> ${escapeHtml(ip)}</li>` : ""}
            ${detail.previousIp ? `<li><b>Previous IP:</b> ${escapeHtml(String(detail.previousIp))}</li>` : ""}
          </ul>
          <p>Confirm it’s you, or lock the session from Security.</p>`,
        ctaLabel: "Confirm it’s me",
        ctaHref: `${String(detail.origin ?? "https://sawamoney.com")}/security`,
      };
    case "device_verify":
      return {
        subject: "Verify this device for Sawa",
        headline: "Device verification required",
        previewText: "Enter this code to trust the new device.",
        bodyHtml: `<p>Use this code to finish verifying your device:</p>
          <p style="font-size:28px;font-weight:800;letter-spacing:0.12em;color:${BITAJO_BRAND.primary}">${escapeHtml(String(detail.code ?? "------"))}</p>
          <p>Code expires in 10 minutes.</p>`,
      };
    case "transfer":
      return {
        subject: "Sawa transfer update",
        headline: "Transfer activity",
        previewText: "There’s new transfer activity on your account.",
        bodyHtml: `<p>${escapeHtml(String(detail.summary ?? "A transfer was processed on your account."))}</p>
          <p><b>When:</b> ${escapeHtml(when)}</p>`,
        ctaLabel: "View activity",
        ctaHref: `${String(detail.origin ?? "https://sawamoney.com")}/home`,
      };
    case "convert":
      return {
        subject: "Sawa convert confirmation",
        headline: "Convert completed",
        previewText: String(detail.summary ?? "Your convert settled."),
        bodyHtml: `<p>${escapeHtml(String(detail.summary ?? "Your convert settled successfully."))}</p>
          <p><b>When:</b> ${escapeHtml(when)}</p>`,
        ctaLabel: "Open wallet",
        ctaHref: `${String(detail.origin ?? "https://sawamoney.com")}/home`,
      };
    case "deposit":
    case "withdrawal":
      return {
        subject: kind === "deposit" ? "Sawa deposit received" : "Sawa withdrawal update",
        headline: kind === "deposit" ? "Deposit received" : "Withdrawal update",
        previewText: String(detail.summary ?? "Wallet movement on your account."),
        bodyHtml: `<p>${escapeHtml(String(detail.summary ?? "There’s a wallet movement on your account."))}</p>
          <p><b>When:</b> ${escapeHtml(when)}</p>`,
        ctaLabel: "View wallet",
        ctaHref: `${String(detail.origin ?? "https://sawamoney.com")}/home`,
      };
    case "promo":
      return {
        subject: "Sawa promo applied",
        headline: "Promo applied",
        previewText: String(detail.summary ?? "A promo was applied to your account."),
        bodyHtml: `<p>${escapeHtml(String(detail.summary ?? "A promo code was applied."))}</p>`,
      };
    case "account_created":
      return {
        subject: "Your Sawa account is ready",
        headline: "Welcome to Sawa",
        previewText: "Your Sawa account is open.",
        bodyHtml: `<p>Your account is open. Confirm your email, then you can hold dollars, crypto, and local cash in one wallet.</p>`,
        ctaLabel: "Open Sawa",
        ctaHref: `${String(detail.origin ?? "https://sawamoney.com")}/home`,
      };
    case "email_verify":
      return {
        subject: "Confirm your Sawa email",
        headline: "Confirm your email",
        previewText: "Confirm this email to finish setting up Sawa.",
        bodyHtml: `<p>Tap the button to confirm this email address and finish setting up your Sawa account.</p>`,
        ctaLabel: "Confirm email",
        ctaHref: String(detail.link ?? `${String(detail.origin ?? "https://sawamoney.com")}/auth/callback`),
      };
    case "password_reset":
      return {
        subject: "Reset your Sawa password",
        headline: "Reset your password",
        previewText: "Use this link to choose a new Sawa password.",
        bodyHtml: `<p>We received a request to reset the password for this Sawa account. If this was you, choose a new password. If you did not ask for this, you can ignore this email.</p>`,
        ctaLabel: "Reset password",
        ctaHref: String(detail.link ?? `${String(detail.origin ?? "https://sawamoney.com")}/forgot`),
      };
    case "login":
      return {
        subject: "Sawa sign-in alert",
        headline: "Successful sign-in",
        previewText: "Someone just signed in to your Sawa account.",
        bodyHtml: `<p>We recorded a successful sign-in.</p>
          <ul>
            <li><b>When:</b> ${escapeHtml(when)}</li>
            ${ip ? `<li><b>IP:</b> ${escapeHtml(ip)}</li>` : ""}
            ${device ? `<li><b>Device:</b> ${escapeHtml(device)}</li>` : ""}
          </ul>`,
        ctaLabel: "Security settings",
        ctaHref: `${String(detail.origin ?? "https://sawamoney.com")}/security`,
      };
    case "security":
    default:
      return {
        subject: "Sawa security notice",
        headline: String(detail.headline ?? "Account notice"),
        previewText: String(detail.summary ?? "Security notice from Sawa."),
        bodyHtml: `<p>${escapeHtml(String(detail.summary ?? "There’s a security update on your account."))}</p>`,
        ctaLabel: "Open Sawa",
        ctaHref: `${String(detail.origin ?? "https://sawamoney.com")}/security`,
      };
  }
}
