import Link from "next/link";
import type { ReactNode } from "react";

const LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
  { href: "/acceptable-use", label: "Acceptable use" },
  { href: "/legal", label: "Legal hub" },
] as const;

export function LegalShell({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <main className="shell" style={{ padding: "1.5rem 0 3rem" }}>
      <header className="row" style={{ marginBottom: "1.75rem" }}>
        <Link className="brand" href="/" style={{ fontSize: "1.45rem" }}>
          Sawa
        </Link>
        <Link className="btn btn-ghost" href="/login">
          Sign in
        </Link>
      </header>

      <nav
        aria-label="Legal"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.65rem 1rem",
          marginBottom: "1.5rem",
          paddingBottom: "1rem",
          borderBottom: "1px solid var(--border)",
        }}
      >
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="muted" style={{ fontSize: "0.92rem" }}>
            {l.label}
          </Link>
        ))}
      </nav>

      <article className="legal-doc rise">
        <h1
          style={{
            fontFamily: "var(--font-display)",
            color: "var(--sand)",
            fontSize: "clamp(1.75rem, 4vw, 2.35rem)",
            margin: "0 0 0.35rem",
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </h1>
        <p className="muted" style={{ margin: "0 0 1.5rem" }}>
          Last updated: {updated} · Contact:{" "}
          <a href="mailto:support@sawamoney.com" style={{ color: "var(--mint)" }}>
            support@sawamoney.com
          </a>
        </p>
        <div className="legal-body">{children}</div>
      </article>

      <footer
        style={{
          marginTop: "2.5rem",
          paddingTop: "1.25rem",
          borderTop: "1px solid var(--border)",
          display: "flex",
          flexWrap: "wrap",
          gap: "0.75rem 1.25rem",
        }}
      >
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="muted" style={{ fontSize: "0.85rem" }}>
            {l.label}
          </Link>
        ))}
      </footer>
    </main>
  );
}
