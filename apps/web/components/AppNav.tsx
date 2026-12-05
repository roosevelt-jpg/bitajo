import Link from "next/link";

const links = [
  { href: "/home", label: "Home" },
  { href: "/deposit", label: "Deposit" },
  { href: "/withdraw", label: "Withdraw" },
  { href: "/convert", label: "Convert" },
  { href: "/history", label: "History" },
];

export function AppNav({ country }: { country?: string }) {
  return (
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "1rem",
        padding: "1.25rem 0",
        flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: "0.75rem" }}>
        <Link href="/home" className="brand" style={{ fontSize: "1.35rem" }}>
          Bitajo
        </Link>
        {country ? (
          <span
            className="muted"
            style={{
              fontSize: "0.75rem",
              border: "1px solid var(--border)",
              borderRadius: 999,
              padding: "0.2rem 0.55rem",
            }}
          >
            {country}
          </span>
        ) : null}
      </div>
      <nav style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap" }}>
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="muted" style={{ fontSize: "0.95rem" }}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
