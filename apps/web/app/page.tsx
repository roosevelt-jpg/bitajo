import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="shell shell-wide" style={{ padding: "1.5rem 0 3rem" }}>
      <header className="row" style={{ marginBottom: "3rem" }}>
        <div className="brand" style={{ fontSize: "1.55rem" }}>
          Bitajo
        </div>
        <Link className="btn btn-ghost" href="/login">
          Sign in
        </Link>
      </header>

      <section
        className="rise"
        style={{
          minHeight: "70vh",
          display: "grid",
          alignContent: "center",
          gap: "1.15rem",
          maxWidth: 640,
        }}
      >
        <p className="brand" style={{ fontSize: "clamp(3rem, 10vw, 5.2rem)", margin: 0, lineHeight: 1 }}>
          Bitajo
        </p>
        <h1 style={{ fontSize: "clamp(1.25rem, 3.4vw, 1.85rem)", fontWeight: 500, margin: 0, lineHeight: 1.35 }}>
          Local money and crypto, settled with certainty.
        </h1>
        <p className="muted" style={{ fontSize: "1.05rem", maxWidth: 480, lineHeight: 1.55, margin: 0 }}>
          Nigeria and Ghana wallets with NGN and GHS rails, plus BTC, USDT, and USDC — MFA-ready and
          ledger-backed.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.35rem" }}>
          <Link className="btn cta-pulse" href="/country">
            Get started
          </Link>
          <Link className="btn btn-ghost" href="/login">
            I already have an account
          </Link>
          <Link className="btn btn-ghost" href="/business">
            Business portal
          </Link>
        </div>
      </section>

      <footer
        style={{
          marginTop: "3rem",
          paddingTop: "1.25rem",
          borderTop: "1px solid var(--border)",
          display: "flex",
          flexWrap: "wrap",
          gap: "0.75rem 1.25rem",
        }}
      >
        <Link className="muted" href="/privacy" style={{ fontSize: "0.85rem" }}>
          Privacy
        </Link>
        <Link className="muted" href="/terms" style={{ fontSize: "0.85rem" }}>
          Terms
        </Link>
        <Link className="muted" href="/cookies" style={{ fontSize: "0.85rem" }}>
          Cookies
        </Link>
        <Link className="muted" href="/acceptable-use" style={{ fontSize: "0.85rem" }}>
          Acceptable use
        </Link>
        <Link className="muted" href="/legal" style={{ fontSize: "0.85rem" }}>
          Legal
        </Link>
      </footer>
    </main>
  );
}
