"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { Icon, Logo } from "@/components/ui/Icon";
import { AppStoreBadge, GooglePlayBadge } from "@/components/ui/StoreBadges";
import { safeCmsHref } from "@/lib/cms/safe-href";
import type { CmsGlobals } from "@/lib/cms/types";

function AnnouncementBar({
  href,
  messages,
}: {
  href: string;
  messages: string[];
}) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (messages.length < 2) return;
    const t = window.setInterval(() => setIdx((i) => (i + 1) % messages.length), 3200);
    return () => window.clearInterval(t);
  }, [messages.length]);
  const text = messages[idx] ?? messages[0] ?? "";
  return (
    <div className="announce">
      <Link href={safeCmsHref(href)} className="announce-roll" key={text}>
        {text}
      </Link>
    </div>
  );
}

export function SiteHeader({ globals }: { globals: CmsGlobals }) {
  const [open, setOpen] = useState(false);
  const { header, announcement } = globals;
  const showAnnouncement =
    announcement?.enabled &&
    (!announcement.endsAt || new Date(announcement.endsAt + "T23:59:59") >= new Date());
  const messages =
    announcement?.messages?.filter(Boolean).length
      ? announcement.messages!.filter(Boolean)
      : announcement?.text
        ? [announcement.text]
        : [];

  return (
    <>
      {showAnnouncement && announcement && messages.length > 0 ? (
        <AnnouncementBar href={announcement.href} messages={messages} />
      ) : null}
      <header className="topnav">
        <div className="in">
          <Logo />
          <nav className={open ? "open" : undefined} aria-label="Primary">
            {header.links.map((l) => (
              <Link key={l.href} href={safeCmsHref(l.href)} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            <Link
              className="mobile-only-link"
              href={safeCmsHref(header.loginHref)}
              onClick={() => setOpen(false)}
            >
              {header.loginLabel}
            </Link>
          </nav>
          <div className="topnav-actions">
            <ThemeToggle />
            <Link className="btn btn-ghost hide-m" href={safeCmsHref(header.loginHref)}>
              {header.loginLabel}
            </Link>
            <Link className="btn btn-primary hide-m" href={safeCmsHref(header.ctaHref)}>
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
        </div>
      </header>
    </>
  );
}

export function SiteCtaBand({ globals }: { globals: CmsGlobals }) {
  const { ctaBand } = globals;
  return (
    <div className="band" style={{ background: "var(--brand)", color: "#fff" }}>
      <div className="wrap row between cta-store-row" style={{ gap: 16 }}>
        <div>
          <h2 style={{ color: "#fff" }}>{ctaBand.heading}</h2>
          <p style={{ opacity: 0.85, marginTop: 6 }}>{ctaBand.body}</p>
        </div>
        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          <a className="storebtn" href={safeCmsHref(globals.contact.appStoreUrl || "/signup")}>
            <AppStoreBadge />
            <span>
              <small>Download on the</small>
              <b>App Store</b>
            </span>
          </a>
          <a className="storebtn" href={safeCmsHref(globals.contact.playStoreUrl || "/signup")}>
            <GooglePlayBadge />
            <span>
              <small>Get it on</small>
              <b>Google Play</b>
            </span>
          </a>
          <Link className="btn btn-lime" href={safeCmsHref(ctaBand.primaryCta.href)}>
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
        <div className="cols footer-cols">
          <div>
            <Logo href="/" light />
            <p style={{ marginTop: 10, fontSize: 13, maxWidth: "32ch" }}>{footer.tagline}</p>
          </div>
          {footer.columns.map((col) => (
            <div key={col.title}>
              <h4>{col.title}</h4>
              <ul>
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={safeCmsHref(l.href)}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="divider" style={{ background: "#252a3c", margin: "24px 0 14px" }} />
        <p className="footer-copy">{footer.disclaimer}</p>
      </div>
    </footer>
  );
}
