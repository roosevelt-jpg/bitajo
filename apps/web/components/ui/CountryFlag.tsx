"use client";

import { useState } from "react";

/** Map common corridor country names / ISO codes → ISO 3166-1 alpha-2. */
const NAME_TO_ISO: Record<string, string> = {
  ghana: "GH",
  nigeria: "NG",
  kenya: "KE",
  "south africa": "ZA",
  uganda: "UG",
  rwanda: "RW",
  canada: "CA",
  uae: "AE",
  "united arab emirates": "AE",
  emirates: "AE",
  "united states": "US",
  usa: "US",
  "united kingdom": "GB",
  uk: "GB",
};

const CURRENCY_TO_ISO: Record<string, string> = {
  GHS: "GH",
  NGN: "NG",
  KES: "KE",
  ZAR: "ZA",
  UGX: "UG",
  RWF: "RW",
  CAD: "CA",
  AED: "AE",
  USD: "US",
  GBP: "GB",
  EUR: "EU",
};

export function resolveCountryIso(input?: string | null): string | null {
  if (!input) return null;
  const raw = input.trim();
  if (!raw) return null;
  if (/^[A-Za-z]{2}$/.test(raw)) return raw.toUpperCase();
  const upper = raw.toUpperCase();
  if (CURRENCY_TO_ISO[upper]) return CURRENCY_TO_ISO[upper]!;
  const byName = NAME_TO_ISO[raw.toLowerCase()];
  return byName ?? null;
}

/** Regional-indicator emoji flag for an ISO country code (e.g. NG → 🇳🇬). */
export function flagEmoji(iso: string): string {
  const cc = iso.toUpperCase();
  if (cc.length !== 2 || !/^[A-Z]{2}$/.test(cc)) return "🏳️";
  return String.fromCodePoint(
    ...[...cc].map((c) => 0x1f1e6 - 65 + c.charCodeAt(0)),
  );
}

/** CDN flag PNG — Windows often renders emoji flags as letter-code circles. */
export function flagImageUrl(iso: string, width = 40): string {
  const cc = iso.toLowerCase();
  return `https://flagcdn.com/w${width}/${cc}.png`;
}

export function CountryFlag({
  country,
  currency,
  iso,
  className,
  title,
}: {
  country?: string | null;
  currency?: string | null;
  iso?: string | null;
  className?: string;
  title?: string;
}) {
  const code =
    resolveCountryIso(iso) ??
    resolveCountryIso(country) ??
    resolveCountryIso(currency);
  const [imgFailed, setImgFailed] = useState(false);
  if (!code) return null;
  const label = title ?? `${code} flag`;
  const emoji = flagEmoji(code);

  return (
    <span
      className={`country-flag${className ? ` ${className}` : ""}`}
      role="img"
      aria-label={label}
      title={title ?? code}
    >
      {imgFailed ? (
        <span className="country-flag-emoji" aria-hidden>
          {emoji}
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- small CDN flags; next/image remotePatterns not required
        <img
          className="country-flag-img"
          src={flagImageUrl(code, 40)}
          srcSet={`${flagImageUrl(code, 40)} 1x, ${flagImageUrl(code, 80)} 2x`}
          width={22}
          height={16}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
        />
      )}
    </span>
  );
}
