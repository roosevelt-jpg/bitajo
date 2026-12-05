import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Acceptable Use Policy",
  description:
    "Bitajo Acceptable Use Policy — prohibited activities for wallet, cards, gift cards, and APIs.",
  alternates: { canonical: "/acceptable-use" },
};

const UPDATED = "5 December 2026";

export default function AcceptableUsePage() {
  return (
    <LegalShell title="Acceptable Use Policy" updated={UPDATED}>
      <p>
        This Acceptable Use Policy (“AUP”) forms part of the Bitajo{" "}
        <a href="/terms">Terms of Service</a>. It applies to all users of the consumer wallet,
        business portal, APIs, virtual cards, gift cards, and related Services.
      </p>

      <h2>1. General standards</h2>
      <p>You must:</p>
      <ul>
        <li>Comply with applicable laws in Nigeria, Ghana, and any other jurisdiction that applies to you</li>
        <li>Provide truthful KYC/KYB information and keep it current</li>
        <li>Use only accounts and payment instruments you are authorized to use</li>
        <li>Respect card network, banking partner, and gift-card issuer rules</li>
        <li>Secure credentials, API keys, webhook secrets, and devices</li>
      </ul>

      <h2>2. Prohibited activities</h2>
      <p>You may not use Bitajo to:</p>
      <ul>
        <li>Engage in fraud, identity theft, phishing, social engineering, or unauthorized account access</li>
        <li>Launder money, finance terrorism, evade sanctions, or conceal the true owner of funds</li>
        <li>Violate export controls, embargoes, or restricted-party lists</li>
        <li>Trade or transfer illegal goods, stolen property, or prohibited substances</li>
        <li>Operate unlicensed money transmission, gambling (where unlawful), or Ponzi / pyramid schemes</li>
        <li>Abuse referrals, promotions, savings, or checkout for artificial volume or self-dealing fraud</li>
        <li>Buy, sell, or redeem gift cards obtained fraudulently or in violation of brand terms</li>
        <li>Misuse virtual cards (including testing stolen PANs, carding, or unauthorized 3DS manipulation)</li>
        <li>Interfere with Service integrity: malware, DDoS, scraping at abusive rates, reverse engineering beyond legal rights</li>
        <li>Harass, threaten, or exploit others, or upload unlawful content via support or KYC channels</li>
        <li>Use the Services if you are under 18</li>
      </ul>

      <h2>3. Business / API-specific rules</h2>
      <ul>
        <li>Do not expose secret API keys in client-side code or public repositories</li>
        <li>Use sandbox credentials only for testing; do not present sandbox as live settlement to end customers</li>
        <li>Deliver accurate checkout amounts and descriptions; do not bait-and-switch</li>
        <li>Honor webhook authenticity checks and protect webhook signing secrets</li>
      </ul>

      <h2>4. Monitoring and enforcement</h2>
      <p>
        We may monitor for fraud and AUP violations, place holds (including gift-card sell orders in
        a fraud queue), freeze cards, reverse or refuse transactions where permitted, suspend
        accounts, revoke API keys, and report activity to partners or authorities. We may request
        additional information to clear screening hits or risk alerts.
      </p>

      <h2>5. Reporting</h2>
      <p>
        Report suspected abuse or security issues to{" "}
        <a href="mailto:support@bitajo.app">support@bitajo.app</a>. Do not publicly disclose
        vulnerabilities before we have had a reasonable chance to remediate.
      </p>

      <h2>6. Changes</h2>
      <p>
        We may update this AUP at{" "}
        <a href="/acceptable-use">https://bitajo.app/acceptable-use</a>. Continued use constitutes
        acceptance where permitted by law.
      </p>
    </LegalShell>
  );
}
