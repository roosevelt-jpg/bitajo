import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Bitajo Terms of Service for the Nigeria and Ghana wallet, cards, payments, and business APIs.",
  alternates: { canonical: "/terms" },
};

const UPDATED = "5 December 2026";

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" updated={UPDATED}>
      <p>
        These Terms of Service (“Terms”) govern your access to and use of Bitajo’s mobile apps,
        website, APIs, and related services (the “Services”). By creating an account, accessing the
        Services, or clicking to accept, you agree to these Terms and our{" "}
        <a href="/privacy">Privacy Policy</a> and <a href="/acceptable-use">Acceptable Use Policy</a>.
      </p>

      <h2>1. About Bitajo</h2>
      <p>
        Bitajo provides digital wallet and related fintech features for customers in Nigeria and
        Ghana, including local fiat balances (NGN / GHS), supported crypto assets (such as BTC,
        USDT, USDC), deposits and withdrawals, conversions, P2P transfers, virtual cards, bill pay,
        gift cards, savings plans, referrals, checkout, and business organization tooling. Contact:{" "}
        <a href="mailto:support@bitajo.app">support@bitajo.app</a>.
      </p>

      <h2>2. Eligibility</h2>
      <ul>
        <li>You must be at least 18 years old and legally able to enter a binding contract</li>
        <li>You must use the Services only in jurisdictions where Bitajo is offered (currently NG and GH launch markets) and as permitted by law</li>
        <li>Business accounts must be operated by authorized representatives of the organization</li>
        <li>We may refuse, suspend, or close accounts that fail eligibility, KYC/KYB, or screening checks</li>
      </ul>

      <h2>3. Account registration and security</h2>
      <ul>
        <li>Provide accurate information and keep it up to date</li>
        <li>Protect your password, transaction PIN, TOTP / MFA factors, and device</li>
        <li>You are responsible for activity under your account until you notify us of unauthorized use</li>
        <li>New devices may trigger additional verification and temporary withdrawal cool-downs</li>
        <li>Biometric unlock, where enabled, uses your device’s secure enclave; it does not replace your obligation to secure the device</li>
      </ul>

      <h2>4. Identity verification (KYC / KYB)</h2>
      <p>
        Higher limits and certain products require identity or business verification. You authorize
        us and our vendors to verify information you submit, including documents and liveness
        checks, and to screen against sanctions, PEP, and fraud lists. We may decline or limit
        service based on risk or legal requirements without transferring prohibited value.
      </p>

      <h2>5. Wallet, payments, and partners</h2>
      <ul>
        <li>Balances are ledger-backed records of value available under the Services</li>
        <li>Fiat deposits and payouts use third-party payment partners; settlement times vary by rail and partner</li>
        <li>Crypto transfers are irreversible once broadcast; always verify addresses and networks</li>
        <li>Virtual cards are issued/processed by card partners (e.g. Lithic when live); card network rules apply</li>
        <li>Gift-card catalog and fulfillment may use partners (e.g. Reloadly when live); sell orders may be held for fraud review</li>
        <li>Quotes, FX, fees, and limits shown in-app before confirmation control the transaction unless law requires otherwise</li>
        <li>In non-production or when partner mock mode is enabled, some rails are simulated and must not be treated as live settlement</li>
      </ul>

      <h2>6. Fees and taxes</h2>
      <p>
        Applicable fees are disclosed in the product flow or pricing materials. You are responsible
        for taxes arising from your use of the Services. We may deduct fees from balances where
        permitted.
      </p>

      <h2>7. Prohibited use</h2>
      <p>
        You must comply with the <a href="/acceptable-use">Acceptable Use Policy</a>. Without
        limitation, you may not use Bitajo for unlawful activity, sanctions evasion, fraud, money
        laundering, terrorist financing, unauthorized access, or abuse of cards / gift cards /
        referrals.
      </p>

      <h2>8. Business / API customers</h2>
      <p>
        Organization admins are responsible for API keys, webhook secrets, sandbox vs live usage,
        and end-customer disclosures. Secrets shown once must be stored securely. We may revoke keys
        that are compromised or used in violation of these Terms.
      </p>

      <h2>9. Intellectual property</h2>
      <p>
        Bitajo, the Bitajo name and marks, software, and content are owned by us or our licensors.
        You receive a limited, non-exclusive, non-transferable license to use the Services as
        provided. You may not reverse engineer, scrape, or misuse the Services except as allowed by
        law.
      </p>

      <h2>10. Availability and changes</h2>
      <p>
        We aim for reliable availability but do not guarantee uninterrupted Service. Features,
        corridors, partners, and limits may change. We may modify or discontinue features with
        notice where required.
      </p>

      <h2>11. Disclaimers</h2>
      <p>
        TO THE MAXIMUM EXTENT PERMITTED BY LAW, THE SERVICES ARE PROVIDED “AS IS” AND “AS
        AVAILABLE.” WE DISCLAIM WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND
        NON-INFRINGEMENT. Crypto assets are volatile; you assume market risk. We are not a bank;
        partner banks and processors provide regulated banking or card services where applicable.
      </p>

      <h2>12. Limitation of liability</h2>
      <p>
        TO THE MAXIMUM EXTENT PERMITTED BY LAW, BITAJO AND ITS AFFILIATES, DIRECTORS, AND SUPPLIERS
        WILL NOT BE LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR
        FOR LOST PROFITS, DATA, OR GOODWILL. OUR AGGREGATE LIABILITY ARISING OUT OF THE SERVICES
        WILL NOT EXCEED THE GREATER OF (A) FEES YOU PAID TO BITAJO FOR THE SERVICES IN THE THREE
        MONTHS BEFORE THE CLAIM OR (B) USD 100 (OR LOCAL EQUIVALENT). SOME JURISDICTIONS DO NOT
        ALLOW CERTAIN LIMITATIONS; IN THOSE CASES OUR LIABILITY IS LIMITED TO THE FULLEST EXTENT
        PERMITTED.
      </p>

      <h2>13. Indemnity</h2>
      <p>
        You will defend and indemnify Bitajo against claims arising from your misuse of the
        Services, violation of these Terms or law, or infringement of third-party rights, except to
        the extent caused by our willful misconduct.
      </p>

      <h2>14. Suspension and termination</h2>
      <p>
        You may stop using the Services at any time and request account closure via{" "}
        <a href="mailto:support@bitajo.app">support@bitajo.app</a>. We may suspend or terminate
        access for risk, legal, or Terms violations. Upon closure, we may retain records as
        required by law (see Privacy Policy). Available balances may be withdrawn subject to
        compliance checks and partner rails.
      </p>

      <h2>15. Governing law and disputes</h2>
      <p>
        These Terms are governed by the laws applicable to Bitajo’s operations serving Nigeria and
        Ghana launch markets, without regard to conflict-of-law rules. Courts or competent forums
        in those markets (or as we later designate in an updated version of these Terms) will have
        jurisdiction, subject to mandatory consumer protections. You and Bitajo will first attempt
        in good faith to resolve disputes by contacting support.
      </p>

      <h2>16. Apple / Google store notes</h2>
      <p>
        If you obtained the iOS app from Apple, Apple has no obligation to provide maintenance or
        support for the app. In the event of any failure of the app to conform to an applicable
        warranty, you may notify Apple, and Apple may refund the purchase price (if any); to the
        maximum extent permitted by law, Apple has no other warranty obligation. Apple and its
        subsidiaries are third-party beneficiaries of these Terms as related to your use of the iOS
        app and may enforce them against you. You represent you are not in a U.S. embargoed country
        or on a denied-party list as applicable to App Store distribution rules.
      </p>

      <h2>17. Changes to Terms</h2>
      <p>
        We may update these Terms by posting a revised version at{" "}
        <a href="/terms">https://bitajo.app/terms</a>. Continued use after the effective date
        constitutes acceptance, except where additional consent is required by law.
      </p>

      <h2>18. Contact</h2>
      <p>
        <a href="mailto:support@bitajo.app">support@bitajo.app</a> ·{" "}
        <a href="/privacy">Privacy</a> · <a href="/cookies">Cookies</a> ·{" "}
        <a href="/acceptable-use">Acceptable use</a>
      </p>
    </LegalShell>
  );
}
