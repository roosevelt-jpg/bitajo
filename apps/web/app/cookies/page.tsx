import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "Bitajo Cookie Policy — how we use cookies and similar technologies on the web app.",
  alternates: { canonical: "/cookies" },
};

const UPDATED = "5 December 2026";

export default function CookiesPage() {
  return (
    <LegalShell title="Cookie Policy" updated={UPDATED}>
      <p>
        This Cookie Policy explains how Bitajo uses cookies and similar technologies on{" "}
        <a href="https://bitajo.app">bitajo.app</a> and related web surfaces. It should be read
        with our <a href="/privacy">Privacy Policy</a>. The Bitajo mobile apps primarily use
        on-device storage (such as SecureStore) rather than browser cookies; mobile storage is
        described in the Privacy Policy.
      </p>

      <h2>1. What are cookies?</h2>
      <p>
        Cookies are small text files stored on your browser. Similar technologies include local
        storage, session storage, and pixels. They help the site function, remember preferences,
        and understand performance.
      </p>

      <h2>2. How we use cookies</h2>
      <h3>2.1 Strictly necessary</h3>
      <ul>
        <li>Authentication / session continuity after you sign in</li>
        <li>Security controls (CSRF-style protections, abuse prevention where implemented)</li>
        <li>Load balancing and basic availability</li>
      </ul>
      <p>These are required for the web app to work and generally cannot be disabled in-product.</p>

      <h3>2.2 Functional</h3>
      <ul>
        <li>Remembering launch-market / country preference (NG or GH) where stored in the browser</li>
        <li>UI preferences that improve usability</li>
      </ul>

      <h3>2.3 Analytics / diagnostics (if enabled)</h3>
      <ul>
        <li>Aggregated performance and error diagnostics to keep the Services reliable</li>
        <li>We do not use third-party advertising cookies to sell your data or retarget you across the web</li>
      </ul>

      <h2>3. Duration</h2>
      <ul>
        <li>Session cookies expire when you close the browser or sign out</li>
        <li>Persistent cookies or local storage remain until they expire, are cleared by you, or are rotated by us</li>
      </ul>

      <h2>4. Your choices</h2>
      <ul>
        <li>Most browsers let you block or delete cookies via settings</li>
        <li>Blocking strictly necessary cookies may prevent sign-in or core wallet features on the web</li>
        <li>You can clear site data for bitajo.app at any time in your browser</li>
      </ul>

      <h2>5. Mobile apps</h2>
      <p>
        The iOS and Android apps use secure on-device storage for session tokens, biometric unlock
        preference, device fingerprint, and country helpers. Push tokens are stored to deliver
        notifications. See the <a href="/privacy">Privacy Policy</a> for details aligned with Apple
        and Google data disclosures.
      </p>

      <h2>6. Changes and contact</h2>
      <p>
        We may update this Policy at <a href="/cookies">https://bitajo.app/cookies</a>. Questions:{" "}
        <a href="mailto:support@bitajo.app">support@bitajo.app</a>.
      </p>
    </LegalShell>
  );
}
