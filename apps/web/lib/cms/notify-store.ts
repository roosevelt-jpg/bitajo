import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  activityEmailCopy,
  brandedEmailHtml,
  type ActivityEmailKind,
} from "@/lib/cms/email-brand";

export type NotifyChannelPrefs = {
  emailLogin: boolean;
  emailNewDevice: boolean;
  emailIpChange: boolean;
  emailTransfers: boolean;
  emailConverts: boolean;
  emailDeposits: boolean;
  emailWithdrawals: boolean;
  emailPromos: boolean;
};

export type SecurityPolicy = {
  requireDeviceVerification: boolean;
  alertOnIpChange: boolean;
  requireStepUpOnIpChange: boolean;
  alertOnLogin: boolean;
  retainAuditDays: number;
};

export type NotifyOutboxItem = {
  id: string;
  at: string;
  to: string;
  kind: ActivityEmailKind;
  subject: string;
  html: string;
  status: "queued" | "sent" | "preview" | "failed";
  detail?: Record<string, string | number | boolean | undefined>;
};

export type NotifyConfig = {
  prefs: NotifyChannelPrefs;
  security: SecurityPolicy;
  fromName: string;
  fromEmail: string;
  logoPath: string;
  updatedAt: string;
};

const DATA_DIR = path.join(process.cwd(), ".data", "cms");
const CONFIG_PATH = path.join(DATA_DIR, "notify.json");
const OUTBOX_PATH = path.join(DATA_DIR, "notify-outbox.json");

function defaultConfig(): NotifyConfig {
  return {
    prefs: {
      emailLogin: true,
      emailNewDevice: true,
      emailIpChange: true,
      emailTransfers: true,
      emailConverts: true,
      emailDeposits: true,
      emailWithdrawals: true,
      emailPromos: true,
    },
    security: {
      requireDeviceVerification: true,
      alertOnIpChange: true,
      requireStepUpOnIpChange: true,
      alertOnLogin: true,
      retainAuditDays: 90,
    },
    fromName: "Sawa",
    fromEmail: "noreply@sawamoney.com",
    logoPath: "/icon-192.png",
    updatedAt: new Date().toISOString(),
  };
}

export function readNotifyConfig(): NotifyConfig {
  try {
    if (!existsSync(CONFIG_PATH)) return defaultConfig();
    const parsed = JSON.parse(readFileSync(CONFIG_PATH, "utf8")) as NotifyConfig;
    const base = defaultConfig();
    return {
      ...base,
      ...parsed,
      logoPath:
        !parsed.logoPath || parsed.logoPath.endsWith(".svg")
          ? base.logoPath
          : parsed.logoPath,
      prefs: { ...base.prefs, ...(parsed.prefs ?? {}) },
      security: { ...base.security, ...(parsed.security ?? {}) },
    };
  } catch {
    return defaultConfig();
  }
}

export function writeNotifyConfig(patch: Partial<NotifyConfig>): NotifyConfig {
  const current = readNotifyConfig();
  const next: NotifyConfig = {
    ...current,
    ...patch,
    prefs: { ...current.prefs, ...(patch.prefs ?? {}) },
    security: { ...current.security, ...(patch.security ?? {}) },
    updatedAt: new Date().toISOString(),
  };
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), "utf8");
  return next;
}

function readOutbox(): NotifyOutboxItem[] {
  try {
    if (!existsSync(OUTBOX_PATH)) return [];
    return JSON.parse(readFileSync(OUTBOX_PATH, "utf8")) as NotifyOutboxItem[];
  } catch {
    return [];
  }
}

function writeOutbox(items: NotifyOutboxItem[]) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(OUTBOX_PATH, JSON.stringify(items.slice(0, 200), null, 2), "utf8");
}

export function listNotifyOutbox(limit = 50): NotifyOutboxItem[] {
  return readOutbox().slice(0, limit);
}

export function enqueueActivityEmail(input: {
  to: string;
  kind: ActivityEmailKind;
  detail?: Record<string, string | number | boolean | undefined>;
  origin?: string;
  status?: NotifyOutboxItem["status"];
}): NotifyOutboxItem {
  const cfg = readNotifyConfig();
  const enabled =
    ((input.kind === "login" ||
      input.kind === "account_created" ||
      input.kind === "email_verify" ||
      input.kind === "password_reset") &&
      cfg.prefs.emailLogin) ||
    (input.kind === "new_device" && cfg.prefs.emailNewDevice) ||
    (input.kind === "ip_change" && cfg.prefs.emailIpChange) ||
    (input.kind === "device_verify" && cfg.prefs.emailNewDevice) ||
    (input.kind === "transfer" && cfg.prefs.emailTransfers) ||
    (input.kind === "convert" && cfg.prefs.emailConverts) ||
    (input.kind === "deposit" && cfg.prefs.emailDeposits) ||
    (input.kind === "withdrawal" && cfg.prefs.emailWithdrawals) ||
    (input.kind === "promo" && cfg.prefs.emailPromos) ||
    input.kind === "security" ||
    input.kind === "generic";

  const copy = activityEmailCopy(input.kind, {
    ...(input.detail ?? {}),
    origin: input.origin ?? "https://sawamoney.com",
  });
  const html = brandedEmailHtml({
    previewText: copy.previewText,
    headline: copy.headline,
    bodyHtml: copy.bodyHtml,
    ctaLabel: copy.ctaLabel,
    ctaHref: copy.ctaHref,
    origin: input.origin,
  });

  const row: NotifyOutboxItem = {
    id: `mail_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
    to: input.to,
    kind: input.kind,
    subject: copy.subject,
    html,
    status: !enabled ? "preview" : (input.status ?? "queued"),
    detail: input.detail,
  };

  const items = readOutbox();
  items.unshift(row);
  writeOutbox(items);
  return row;
}
