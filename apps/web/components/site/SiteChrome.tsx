"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, Logo } from "@/components/ui/Icon";
import type { CmsGlobals } from "@/lib/cms/types";

export function SiteHeader({ globals }: { globals: CmsGlobals }) {
  const [open, setOpen] = useState(false);
  const { header, announcement } = globals;
  const showAnnouncement =
    announcement?.enabled &&
    (!announcement.endsAt || new Date(announcement.endsAt + "T23:59:59") >= new Date());

  return (
    <>
      {showAnnouncement && announcement ? (
        <div
          className="announce"
          style={{
            background: "var(--ink)",
            color: "#fff",
            textAlign: "center",
            padding: "10px 16px",
            fontSize: 14,
          }}
        >
          <Link href={announcement.href} style={{ color: "inherit", textDecoration: "none" }}>
            {announcement.text}
          </Link>
        </div>
      ) : null}
      <header className="topnav">
        <div className="in">
          <Logo />
          <nav className={open ? "open" : undefined} aria-label="Primary">
            {header.links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            <Link className="mobile-only-link" href={header.loginHref} onClick={() => setOpen(false)}>
              {header.loginLabel}
            </Link>
          </nav>
          <Link className="btn btn-ghost hide-m" href={header.loginHref}>
            {header.loginLabel}
          </Link>
          <Link className="btn btn-primary hide-m" href={header.ctaHref}>
            {header.ctaLabel}
          </Link>
          <button
            type="button"
            className="iconbtn menu"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </header>
    </>
  );
}

export function SiteCtaBand({ globals }: { globals: CmsGlobals }) {
  const { ctaBand } = globals;
  return (
    <div className="band" style={{ background: "var(--brand)", color: "#fff" }}>
      <div className="wrap row between" style={{ gap: 24 }}>
        <div>
          <h2 style={{ color: "#fff" }}>{ctaBand.heading}</h2>
          <p style={{ opacity: 0.85, marginTop: 8 }}>{ctaBand.body}</p>
        </div>
        <div className="row">
          <a className="storebtn" href={globals.contact.appStoreUrl || "/signup"}>
            <Icon name="phone" className="i lg" />
            <span>
              <small>Download on the</small>
              <b>App Store</b>
            </span>
          </a>
          <a className="storebtn" href={globals.contact.playStoreUrl || "/signup"}>
            <Icon name="download" className="i lg" />
            <span>
              <small>Get it on</small>
              <b>Google Play</b>
            </span>
          </a>
          <Link className="btn btn-lime" href={ctaBand.primaryCta.href} style={{ minHeight: 52 }}>
            {ctaBand.primaryCta.label}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SiteFooter({ globals }: { globals: CmsGlobals }) {
  const { footer } = globals;
  return (
    <footer className="footer band">
      <div className="wrap">
        <div className="cols">
          <div>
            <Logo href="/" light />
            <p style={{ marginTop: 14, fontSize: 14, maxWidth: "32ch" }}>{footer.tagline}</p>
          </div>
          {footer.columns.map((col) => (
            <div key={col.title}>
              <h4>{col.title}</h4>
              <ul>
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="divider" style={{ background: "#252a3c", margin: "32px 0 20px" }} />
        <p style={{ fontSize: 13, color: "#8c93ab", maxWidth: "90ch" }}>{footer.disclaimer}</p>
      </div>
    </footer>
  );
}
