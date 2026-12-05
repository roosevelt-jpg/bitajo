import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell } from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Legal",
  description: "Bitajo legal policies for App Store and Google Play compliance.",
  alternates: { canonical: "/legal" },
};

const UPDATED = "5 December 2026";

const DOCS = [
  {
    href: "/privacy",
    title: "Privacy Policy",
    detail: "Data we collect, use, share, retain, and your rights — required for store listings.",
  },
  {
    href: "/terms",
    title: "Terms of Service",
    detail: "Account rules, KYC, fees, liability, and App Store / Play beneficiary language.",
  },
  {
    href: "/cookies",
    title: "Cookie Policy",
    detail: "Cookies and similar tech on the web app; mobile storage summary.",
  },
  {
    href: "/acceptable-use",
    title: "Acceptable Use Policy",
    detail: "Prohibited fraud, AML, carding, gift-card abuse, and API misuse.",
  },
] as const;

export default function LegalHubPage() {
  return (
    <LegalShell title="Legal" updated={UPDATED}>
      <p>
        These policies apply to Bitajo web and mobile (<code>app.bitajo.mobile</code>) for Nigeria
        and Ghana. Host them publicly before App Store / Play Store review. Support:{" "}
        <a href="mailto:support@bitajo.app">support@bitajo.app</a>.
      </p>
      <div style={{ display: "grid", gap: "0.85rem" }}>
        {DOCS.map((d) => (
          <Link
            key={d.href}
            href={d.href}
            className="panel"
            style={{ display: "grid", gap: "0.25rem", padding: "1rem 1.1rem" }}
          >
            <strong style={{ color: "var(--sand)" }}>{d.title}</strong>
            <span className="muted" style={{ fontSize: "0.92rem" }}>
              {d.detail}
            </span>
          </Link>
        ))}
      </div>
    </LegalShell>
  );
}
