"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, Logo } from "@/components/ui/Icon";
import { NotificationBell } from "@/components/NotificationBell";
import { t } from "@/lib/cms/ui-strings";
import { api, loadUserId } from "@/lib/api";
import { SupportChat } from "@/components/SupportChat";

const RAIL: Array<
  | { type: "link"; href: string; label: string; icon: string }
  | { type: "grp"; label: string }
> = [
  { type: "link", href: "/home", label: "Home", icon: "home" },
  { type: "link", href: "/deposit", label: "Wallets", icon: "wallet" },
  { type: "link", href: "/convert", label: "Buy, sell and swap", icon: "swap" },
  { type: "link", href: "/send", label: "Send", icon: "send" },
  { type: "link", href: "/deposit", label: "Receive", icon: "receive" },
  { type: "link", href: "/history", label: "Transactions", icon: "list" },
  { type: "grp", label: "Money tools" },
  { type: "link", href: "/usd", label: "USD account", icon: "building" },
  { type: "link", href: "/cards", label: "Cards", icon: "card" },
  { type: "link", href: "/gift-cards", label: "Gift cards", icon: "gift" },
  { type: "link", href: "/bills", label: "Bills and airtime", icon: "bolt" },
  { type: "link", href: "/savings", label: "Savings", icon: "piggy" },
  { type: "link", href: "/portal", label: "Pay links", icon: "link" },
  { type: "grp", label: "Account" },
  { type: "link", href: "/referrals", label: "Rewards", icon: "star" },
  { type: "link", href: "/security", label: "Settings", icon: "gear" },
  { type: "link", href: "/support", label: "Support", icon: "help" },
  { type: "link", href: "/kyc", label: "Verification", icon: "shield" },
];

const TABS = [
  { href: "/home", label: "Home", icon: "home" },
  { href: "/convert", label: "Trade", icon: "swap" },
  { href: "/cards", label: "Cards", icon: "card" },
  { href: "/bills", label: "Pay", icon: "bolt" },
  { href: "/security", label: "More", icon: "menu" },
];

function navOn(pathname: string, href: string) {
  if (href === "/home") return pathname === "/home";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  children,
  country,
  title,
}: {
  children: ReactNode;
  country?: string;
  title?: string;
}) {
  const pathname = usePathname();
  const [railOpen, setRailOpen] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [staff, setStaff] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    const userId = loadUserId();
    if (!userId) return;
    void api
      .profile(userId)
      .then((profile) => {
        setAvatar(profile.avatarData);
        setStaff(Boolean(profile.staffRole));
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="shell">
      <aside className={`rail${railOpen ? " open" : ""}`} aria-label="App navigation">
        <Logo href="/home" />
        {country ? (
          <span className="pill" style={{ alignSelf: "flex-start", margin: "0 10px 8px" }}>
            {country}
          </span>
        ) : null}
        {RAIL.map((item, i) =>
          item.type === "grp" ? (
            <div key={`g-${item.label}-${i}`} className="grp">
              {item.label}
            </div>
          ) : (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href}
              className={`nav${navOn(pathname, item.href) ? " on" : ""}`}
              onClick={() => setRailOpen(false)}
            >
              <Icon name={item.icon} />
              {item.label}
            </Link>
          ),
        )}
        {staff ? (
          <Link href="/ops" className={`nav${navOn(pathname, "/ops") ? " on" : ""}`} onClick={() => setRailOpen(false)}>
            <Icon name="shield" />
            Ops
          </Link>
        ) : null}
        <Link href="/login" className="nav" style={{ marginTop: "auto" }}>
          <Icon name="logout" />
          Log out
        </Link>
      </aside>

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="iconbtn mobile-only"
            aria-label="Menu"
            onClick={() => setRailOpen((v) => !v)}
          >
            <Icon name="menu" />
          </button>
          <div className="search">
            <input
              aria-label="Search"
              placeholder={t("app.search.placeholder")}
              readOnly
            />
          </div>
          <div style={{ flex: 1 }} />
          {title ? <span className="hide-m" style={{ fontWeight: 600 }}>{title}</span> : null}
          <NotificationBell />
          <Link
            href="/security"
            className="row"
            style={{ gap: 10, textDecoration: "none", color: "inherit" }}
          >
            <span className="avatar">
              {avatar ? <img src={avatar} alt="" /> : (country ?? "S")}
            </span>
            <span className="hide-m" style={{ fontWeight: 600, fontSize: 14 }}>
              Account
            </span>
          </Link>
        </header>

        <main className="content">{children}</main>
        <button type="button" className="btn btn-primary assistfab" onClick={() => setChatOpen((value) => !value)}>
          {chatOpen ? "Close chat" : "Chat"}
        </button>
        {chatOpen ? (
          <div className="assistpanel">
            <SupportChat compact />
          </div>
        ) : null}

        <nav className="tabbar" aria-label="Primary">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className={navOn(pathname, tab.href) ? "on" : undefined}
            >
              <Icon name={tab.icon} />
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      {railOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setRailOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgb(0 0 0 / .35)",
            border: 0,
            zIndex: 60,
          }}
          className="mobile-only"
        />
      ) : null}
    </div>
  );
}

/** @deprecated Prefer AppShell — kept for gradual migration */
export { AppShell as AppNav };
