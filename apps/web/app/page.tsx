import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="shell" style={{ padding: "2.5rem 0 4rem" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "4rem",
        }}
      >
        <div className="brand" style={{ fontSize: "1.6rem" }}>
          Bitajo
        </div>
        <Link className="btn btn-ghost" href="/login">
          Sign in
        </Link>
      </header>

      <section
        className="rise"
        style={{
          minHeight: "68vh",
          display: "grid",
          alignContent: "center",
          gap: "1.25rem",
          maxWidth: 720,
        }}
      >
        <p className="brand" style={{ fontSize: "clamp(3rem, 8vw, 5.5rem)", margin: 0 }}>
          Bitajo
        </p>
        <h1 style={{ fontSize: "clamp(1.4rem, 3vw, 2rem)", fontWeight: 500, margin: 0 }}>
          Local money and crypto, settled with certainty.
        </h1>
        <p className="muted" style={{ fontSize: "1.05rem", maxWidth: 520, lineHeight: 1.55 }}>
          Nigeria and Ghana wallets with NGN and GHS rails, BTC, USDT, and USDC — MFA-ready and
          ledger-backed.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
          <Link className="btn cta-pulse" href="/country">
            Get started
          </Link>
          <Link className="btn btn-ghost" href="/login">
            I already have an account
          </Link>
        </div>
      </section>
    </main>
  );
}
