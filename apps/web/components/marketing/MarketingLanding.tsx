import Link from "next/link";
import { MarketingFaq } from "./Faq";
import { PhoneMock } from "./PhoneMock";

const FEATURES = [
  {
    title: "Trade crypto in local currency",
    body: "Buy and sell BTC, USDT, and USDC against NGN or GHS — clear quotes before you confirm.",
  },
  {
    title: "Gift cards, buy & sell",
    body: "Purchase from catalog or sell cards for wallet credit after review. Built for NG and GH.",
  },
  {
    title: "Fast local payouts",
    body: "Cash out to Nigerian and Ghanaian bank accounts with PIN-protected withdrawals.",
  },
  {
    title: "USD accounts & cards",
    body: "Receive USD, issue virtual cards, set limits, and handle 3DS challenges in one wallet.",
  },
  {
    title: "Bills & everyday spend",
    body: "Pay utilities across NG and GH without leaving Bitajo.",
  },
  {
    title: "Fair & transparent",
    body: "Rates and fees shown up front. Ledger-backed balances you can audit in History.",
  },
] as const;

const STEPS = [
  {
    n: "01",
    title: "Create your account",
    body: "Sign up for Nigeria or Ghana in minutes, then complete quick KYC when you need higher limits.",
  },
  {
    n: "02",
    title: "Fund your wallet",
    body: "Deposit via local virtual account, receive USD, or bring in supported crypto.",
  },
  {
    n: "03",
    title: "Move money your way",
    body: "Convert, send, pay bills, use cards, save automatically, or cash out instantly.",
  },
] as const;

const QUOTES = [
  {
    quote:
      "Best rates I’ve seen for USDT to Naira. Funds hit my bank without the usual drama.",
    name: "Adaeze O.",
    place: "Lagos",
  },
  {
    quote:
      "As a beginner in Accra, the app felt clean. First convert took minutes.",
    name: "Kwame B.",
    place: "Accra",
  },
  {
    quote:
      "Receiving USD from clients abroad and converting to GHS is finally simple.",
    name: "Ama S.",
    place: "Kumasi",
  },
  {
    quote:
      "Gift-card sells settle after review — I trust the fraud checks for my shop.",
    name: "Tunde A.",
    place: "Abuja",
  },
] as const;

export function MarketingLanding() {
  return (
    <div className="mkt">
      <header className="mkt-nav">
        <div className="mkt-nav-inner">
          <Link href="/" className="mkt-logo">
            Bitajo
          </Link>
          <nav className="mkt-nav-links" aria-label="Marketing">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
            <Link href="/business">Business</Link>
          </nav>
          <div className="mkt-nav-cta">
            <Link className="btn btn-ghost mkt-btn-compact" href="/login">
              Sign in
            </Link>
            <Link className="btn mkt-btn-compact" href="/country">
              Get Bitajo
            </Link>
          </div>
        </div>
      </header>

      <section className="mkt-hero">
        <div className="mkt-hero-copy rise">
          <p className="mkt-hero-brand">Bitajo</p>
          <h1>The modern way to move money across Nigeria and Ghana.</h1>
          <p className="mkt-hero-sub">
            Get paid in USD, trade crypto, buy and sell gift cards, pay bills,
            and withdraw to local banks — all in one ledger-backed wallet.
          </p>
          <div className="mkt-hero-actions">
            <Link className="btn cta-pulse" href="/country">
              Get Bitajo
            </Link>
            <Link className="btn btn-ghost" href="/login">
              I already have an account
            </Link>
          </div>
        </div>
        <div className="mkt-hero-visual rise-delay">
          <PhoneMock />
        </div>
      </section>

      <section className="mkt-band" id="features">
        <div className="mkt-section-head">
          <h2>Built for Nigeria and Ghana</h2>
          <p className="muted">
            Do more with your money. Trade, convert, and transact in NGN and GHS.
          </p>
        </div>
        <div className="mkt-feature-grid">
          {FEATURES.map((f) => (
            <article key={f.title} className="mkt-feature">
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mkt-secure">
        <div className="mkt-secure-inner">
          <p className="mkt-kicker">And we built it just for you</p>
          <h2>Safe &amp; secure</h2>
          <p className="muted mkt-secure-copy">
            Bank-grade transport encryption, MFA, device binding, PIN-gated
            payouts, and a double-entry ledger. Your biometric unlock stays on
            your phone.
          </p>
          <Link className="btn" href="/country">
            Create your account
          </Link>
        </div>
      </section>

      <section className="mkt-band" id="how">
        <div className="mkt-section-head">
          <h2>Start in three steps</h2>
          <p className="muted">From signup to your first transfer — without the stress.</p>
        </div>
        <ol className="mkt-steps">
          {STEPS.map((s) => (
            <li key={s.n} className="mkt-step">
              <span className="mkt-step-n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mkt-band mkt-quotes-band" id="stories">
        <div className="mkt-section-head">
          <h2>What our users say</h2>
          <p className="muted">Voices from Lagos to Accra — the kind of certainty we design for.</p>
        </div>
        <div className="mkt-quotes">
          {QUOTES.map((q) => (
            <blockquote key={q.name} className="mkt-quote">
              <p>“{q.quote}”</p>
              <footer>
                <strong>{q.name}</strong>
                <span className="muted"> · {q.place}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      <section className="mkt-band" id="faq">
        <div className="mkt-section-head">
          <h2>Have questions?</h2>
          <p className="muted">Straight answers before you open an account.</p>
        </div>
        <MarketingFaq />
      </section>

      <section className="mkt-cta-final">
        <h2>Handle money your way</h2>
        <p className="muted">
          NGN, GHS, USD, crypto, cards, and gift cards — settled with certainty.
        </p>
        <div className="mkt-hero-actions">
          <Link className="btn cta-pulse" href="/country">
            Get Bitajo
          </Link>
          <Link className="btn btn-ghost" href="/business">
            Explore business
          </Link>
        </div>
      </section>

      <footer className="mkt-footer">
        <div className="mkt-footer-top">
          <div>
            <p className="mkt-logo">Bitajo</p>
            <p className="muted" style={{ maxWidth: 320, marginTop: "0.5rem" }}>
              Consumer and business wallets for Ghana and Nigeria.
            </p>
          </div>
          <div className="mkt-footer-cols">
            <div>
              <p className="mkt-footer-label">Product</p>
              <Link href="/country">Get started</Link>
              <Link href="/login">Sign in</Link>
              <Link href="/business">Business</Link>
            </div>
            <div>
              <p className="mkt-footer-label">Legal</p>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/cookies">Cookies</Link>
              <Link href="/acceptable-use">Acceptable use</Link>
              <Link href="/legal">Legal hub</Link>
            </div>
            <div>
              <p className="mkt-footer-label">Contact</p>
              <a href="mailto:support@bitajo.app">support@bitajo.app</a>
            </div>
          </div>
        </div>
        <p className="muted mkt-footer-fine">
          © {new Date().getFullYear()} Bitajo. 18+ only. Not a bank — partner
          rails settle fiat and cards.
        </p>
      </footer>
    </div>
  );
}
