"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const topLinks = [
  { href: "/home", label: "Home" },
  { href: "/usd", label: "USD" },
  { href: "/gift-cards", label: "Gifts" },
  { href: "/bills", label: "Bills" },
  { href: "/cards", label: "Cards" },
  { href: "/kyc", label: "KYC" },
  { href: "/support", label: "Support" },
];

const bottomLinks = [
  { href: "/home", label: "Home" },
  { href: "/bills", label: "Pay" },
  { href: "/cards", label: "Cards" },
  { href: "/convert", label: "Convert" },
  { href: "/history", label: "History" },
];

export function AppNav({ country }: { country?: string }) {
  const pathname = usePathname();

  return (
    <>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          padding: "1rem 0 0.75rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: "0.65rem" }}>
          <Link href="/home" className="brand" style={{ fontSize: "1.4rem" }} aria-label="Bitajo home">
            Bitajo
          </Link>
          {country ? <span className="badge">{country}</span> : null}
        </div>
        <nav aria-label="Account" style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap" }}>
          {topLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="muted"
              style={{ fontSize: "0.92rem" }}
              aria-current={pathname === l.href ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </header>

      <nav className="bottom-nav" aria-label="Primary">
        <div className="bottom-nav-inner">
          {bottomLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? "page" : undefined}
            >
              <span aria-hidden style={{ fontSize: "1rem" }}>
                {l.label === "Home"
                  ? "⌂"
                  : l.label === "Pay"
                    ? "⚡"
                    : l.label === "Cards"
                      ? "◇"
                      : l.label === "Convert"
                        ? "⇄"
                        : "☰"}
              </span>
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
