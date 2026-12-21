"use client";

import Link from "next/link";
import type { ReactNode } from "react";

const GROUPS: Array<{ label: string; links: Array<{ href: string; label: string }> }> = [
  {
    label: "Overview",
    links: [
      { href: "/admin/ops", label: "Dashboard" },
      { href: "/ops", label: "Live console" },
    ],
  },
  {
    label: "Customers",
    links: [
      { href: "/admin/ops/users", label: "Users" },
      { href: "/admin/ops/kyc", label: "KYC reviews" },
      { href: "/admin/ops/tickets", label: "Tickets" },
    ],
  },
  {
    label: "Money",
    links: [
      { href: "/admin/ops/transactions", label: "Transactions" },
      { href: "/admin/ops/withdrawals", label: "Withdrawals" },
      { href: "/admin/ops/cards", label: "Cards" },
      { href: "/admin/ops/bills", label: "Bills" },
      { href: "/admin/ops/treasury", label: "Treasury" },
      { href: "/admin/ops/rates", label: "Rates & profit" },
    ],
  },
  {
    label: "Risk",
    links: [
      { href: "/admin/ops/fraud", label: "Gift card queue" },
      { href: "/admin/ops/compliance", label: "Compliance" },
      { href: "/admin/ops/audit", label: "Audit log" },
    ],
  },
  {
    label: "Growth",
    links: [
      { href: "/admin/ops/promotions", label: "Promotions" },
      { href: "/admin/ops/reports", label: "Reports" },
    ],
  },
  {
    label: "Platform",
    links: [
      { href: "/admin/ops/staff", label: "Staff" },
      { href: "/admin/ops/settings", label: "Settings" },
      { href: "/admin/ops/flags", label: "Feature flags" },
      { href: "/admin/content", label: "CMS" },
      { href: "/home", label: "App home" },
    ],
  },
];

function linkActive(active: string, href: string) {
  if (href === "/admin/ops") return active === "/admin/ops";
  if (href === "/ops") return active === "/ops";
  return active === href || active.startsWith(`${href}/`);
}

export function AdminChrome({
  title,
  subtitle,
  active,
  children,
}: {
  title: string;
  subtitle?: string;
  active: string;
  children: ReactNode;
}) {
  return (
    <div className="cms-admin">
      <aside className="side" aria-label="Admin navigation">
        <Link href="/admin/ops" className="logo">
          sawa
          <span>Admin</span>
        </Link>
        {GROUPS.map((group) => (
          <div key={group.label} className="side-group">
            <p className="grp">{group.label}</p>
            {group.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={linkActive(active, l.href) ? "on" : undefined}
              >
                {l.label}
              </Link>
            ))}
          </div>
        ))}
      </aside>
      <div className="body">
        <header className="admin-pagehead">
          <div>
            <p className="admin-eyebrow">Operations</p>
            <h1>{title}</h1>
            {subtitle ? <p className="admin-sub">{subtitle}</p> : null}
          </div>
        </header>
        <div className="admin-panel">{children}</div>
      </div>
    </div>
  );
}
