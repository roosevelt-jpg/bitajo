import type { Request } from "express";

export type LoginTelemetry = {
  ip?: string;
  userAgent?: string;
  city?: string;
  country?: string;
  region?: string;
  areaCode?: string;
  imei?: string;
  timezone?: string;
  locale?: string;
  fingerprint?: string;
};

function header(req: Request, name: string): string | undefined {
  const raw = req.headers[name];
  if (typeof raw === "string" && raw.trim()) return decodeURIComponent(raw.trim());
  if (Array.isArray(raw) && raw[0]) return decodeURIComponent(raw[0].trim());
  return undefined;
}

export function clientIp(req: Request): string | undefined {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.length > 0) return xf.split(",")[0]?.trim();
  return req.ip || req.socket?.remoteAddress || undefined;
}

export function geoFromRequest(req: Request): Pick<LoginTelemetry, "city" | "country" | "region"> {
  return {
    city: header(req, "x-vercel-ip-city") ?? header(req, "cf-ipcity"),
    country:
      header(req, "x-vercel-ip-country") ??
      header(req, "cf-ipcountry") ??
      header(req, "x-country-code"),
    region:
      header(req, "x-vercel-ip-country-region") ??
      header(req, "cf-region") ??
      header(req, "x-vercel-ip-timezone"),
  };
}

export function areaCodeFromPhone(phone?: string | null): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/[^\d+]/g, "");
  const match = digits.match(/^\+(\d{1,3})/);
  return match?.[1];
}

export function normalizeImei(value?: string | null): string | undefined {
  if (!value) return undefined;
  const digits = value.replace(/\D/g, "");
  if (digits.length < 14 || digits.length > 16) return undefined;
  return digits;
}

export function mergeTelemetry(
  req: Request,
  body: {
    deviceFingerprint?: string;
    city?: string;
    country?: string;
    region?: string;
    areaCode?: string;
    imei?: string;
    timezone?: string;
    locale?: string;
    phone?: string;
  },
): LoginTelemetry {
  const geo = geoFromRequest(req);
  return {
    ip: clientIp(req),
    userAgent: typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : undefined,
    city: body.city?.trim() || geo.city,
    country: body.country?.trim() || geo.country,
    region: body.region?.trim() || geo.region,
    areaCode: body.areaCode?.trim() || areaCodeFromPhone(body.phone),
    imei: normalizeImei(body.imei),
    timezone: body.timezone?.trim(),
    locale: body.locale?.trim(),
    fingerprint: body.deviceFingerprint,
  };
}
