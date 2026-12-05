import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Bitajo Privacy Policy — how we collect, use, share, and retain personal data for our Nigeria and Ghana wallet apps.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "5 December 2026";

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" updated={UPDATED}>
      <p>
        This Privacy Policy explains how Bitajo (“Bitajo”, “we”, “us”, or “our”) collects, uses,
        shares, and protects personal information when you use the Bitajo mobile applications,
        website, APIs, and related services (the “Services”). Bitajo provides digital wallet,
        payments, virtual card, bill-pay, gift-card, and business tooling for customers in Nigeria
        (NG) and Ghana (GH).
      </p>
      <p>
        By creating an account or using the Services, you acknowledge this Policy. If you do not
        agree, do not use the Services. For questions or privacy requests, contact{" "}
        <a href="mailto:support@bitajo.app">support@bitajo.app</a>.
      </p>

      <h2>1. Who we are</h2>
      <p>
        Bitajo operates consumer and business wallet products for launch markets Nigeria and Ghana.
        Operational and support contact: <a href="mailto:support@bitajo.app">support@bitajo.app</a>.
        This Policy applies to App Store and Google Play listings for package{" "}
        <code>app.bitajo.mobile</code>, the web app at bitajo.app, and related staging environments.
      </p>

      <h2>2. Information we collect</h2>
      <h3>2.1 Account and identity</h3>
      <ul>
        <li>Email address, phone number, password (stored as a one-way hash), and country of launch (NG or GH)</li>
        <li>Device fingerprint / device identifiers used for login binding and new-device security cool-downs</li>
        <li>KYC information you submit (government ID images, selfie / liveness captures, and related case metadata), processed with our KYC vendor when live</li>
        <li>Business / KYB details for organization accounts (company name, registration number, sandbox vs live flags)</li>
      </ul>
      <h3>2.2 Financial and product activity</h3>
      <ul>
        <li>Wallet balances, ledger entries, deposits, withdrawals, conversions, P2P sends, and crypto withdrawals</li>
        <li>Virtual card data needed to issue and operate cards (including last4, status, spending controls, PIN-set status; full PAN is handled by the card issuer / processor)</li>
        <li>Bill payments, gift-card purchase and sell orders, USD receive-account details, checkout sessions, savings plans, and referral codes / rewards</li>
        <li>Support tickets and messages you send to us</li>
      </ul>
      <h3>2.3 Security and device signals</h3>
      <ul>
        <li>Transaction PIN hash, TOTP enrollment status, and whether biometric unlock is enabled on your device</li>
        <li>Biometric templates stay on your device; we only store a preference that unlock is enabled</li>
        <li>Push notification tokens</li>
        <li>Optional diagnostics, crash reports, and OpenTelemetry traces / metrics when enabled in our infrastructure</li>
      </ul>
      <h3>2.4 Automatically collected technical data</h3>
      <ul>
        <li>IP address, approximate location derived from IP, browser or app version, OS, and request timestamps</li>
        <li>Cookies or similar technologies on the web app (see our <a href="/cookies">Cookie Policy</a>)</li>
      </ul>
      <p>We do not knowingly collect precise continuous GPS location for the consumer wallet.</p>

      <h2>3. How we use information</h2>
      <ul>
        <li>Provide, operate, and improve the Services (wallets, payments, cards, bills, gift cards, business APIs)</li>
        <li>Authenticate users, enforce MFA / PIN / device binding, and prevent account takeover</li>
        <li>Complete KYC/KYB, fraud checks, sanctions / PEP screening, and other compliance obligations</li>
        <li>Process transactions with payment, banking, card, gift-card, and crypto partners</li>
        <li>Send transactional notifications (receipts, security alerts, OTP / 3DS where applicable)</li>
        <li>Respond to support requests and investigate disputes or abuse</li>
        <li>Comply with law, respond to lawful requests, and protect rights, safety, and integrity of the Services</li>
      </ul>
      <p>
        We do not sell personal information. We do not use your content for third-party advertising
        networks.
      </p>

      <h2>4. Legal bases (where applicable)</h2>
      <p>
        Depending on your location and applicable law, we process data to perform our contract with
        you, to meet legal obligations (including financial crime and record-keeping rules), for
        legitimate interests such as security and product integrity, and with consent where required
        (for example certain push marketing or optional cookies).
      </p>

      <h2>5. Sharing and processors</h2>
      <p>We share personal data only as needed with:</p>
      <ul>
        <li>
          Payment and banking partners (for example local collection / payout rails such as Paystack
          or successors) to fund and withdraw fiat
        </li>
        <li>Card issuing / processing partners (for example Lithic when live) for virtual cards and 3-D Secure</li>
        <li>Gift-card partners (for example Reloadly when live) for catalog and fulfillment</li>
        <li>KYC / identity verification vendors when live</li>
        <li>Cloud hosting, email/SMS, push notification, and observability providers under contract</li>
        <li>Professional advisors, auditors, and regulators when legally required</li>
        <li>A successor entity in connection with a merger, acquisition, or asset transfer, subject to appropriate protections</li>
      </ul>
      <p>
        Partners receive only what is required to perform their function. When{" "}
        <code>PARTNERS_MODE=mock</code> is enabled in non-production, partner traffic may be
        simulated and not leave our systems.
      </p>

      <h2>6. International transfers</h2>
      <p>
        Infrastructure and processors may be located outside Nigeria or Ghana. Where we transfer
        personal data internationally, we use appropriate contractual and technical safeguards
        consistent with applicable law.
      </p>

      <h2>7. Retention</h2>
      <ul>
        <li>Account profile data: for the life of the account, then deleted or anonymized after closure subject to legal holds</li>
        <li>Ledger, transaction, KYC/KYB, and screening records: retained as required for financial regulation, AML, tax, and dispute resolution (often several years)</li>
        <li>Support tickets: retained as needed to resolve issues and for quality / compliance review</li>
        <li>Device fingerprints, push tokens, and session tokens: retained while useful for security, then rotated or removed</li>
        <li>Diagnostics / traces: retained for operational windows appropriate to incident response</li>
      </ul>

      <h2>8. Security</h2>
      <p>
        We use industry-standard controls including encrypted transport (TLS), hashed credentials and
        PINs, access controls, audit logging, and environment separation. No method of transmission
        or storage is 100% secure; please use a strong unique password, enable MFA/TOTP, and protect
        your device.
      </p>

      <h2>9. Your rights and choices</h2>
      <p>
        Subject to Nigerian, Ghanaian, and other applicable law, you may request access, correction,
        deletion, restriction, or a copy of certain personal data, and you may object to some
        processing. You can:
      </p>
      <ul>
        <li>Update profile-related details in-app where available</li>
        <li>Disable biometric unlock in Security settings (biometrics remain on-device)</li>
        <li>Disable push notifications in your OS settings</li>
        <li>
          Request account closure or data rights by emailing{" "}
          <a href="mailto:support@bitajo.app">support@bitajo.app</a> from your registered email
        </li>
      </ul>
      <p>
        We may retain information we are legally required to keep (for example completed
        transactions and KYC) even after account closure.
      </p>

      <h2>10. Children</h2>
      <p>
        The Services are intended for adults 18 years and older. We do not knowingly collect
        personal information from children under 18. If you believe a minor has created an account,
        contact us and we will take appropriate action.
      </p>

      <h2>11. App Store / Play Store disclosures</h2>
      <p>
        Our mobile app may access Face ID / biometrics (on-device unlock), notifications, and network
        connectivity. Data categories disclosed to Apple and Google (account, financial info, device
        IDs, diagnostics) are intended to align with this Policy. Review notes for store reviewers
        may reference a demo account and mock partner mode.
      </p>

      <h2>12. Changes</h2>
      <p>
        We may update this Policy from time to time. We will post the revised version at{" "}
        <a href="/privacy">https://bitajo.app/privacy</a> with an updated date and, where required,
        provide additional notice in-app or by email.
      </p>

      <h2>13. Contact</h2>
      <p>
        Privacy and data-protection requests:{" "}
        <a href="mailto:support@bitajo.app">support@bitajo.app</a>
        <br />
        Related policies: <a href="/terms">Terms of Service</a> · <a href="/cookies">Cookie Policy</a>{" "}
        · <a href="/acceptable-use">Acceptable Use</a>
      </p>
    </LegalShell>
  );
}
