import Link from "next/link";
import type { ReactNode } from "react";

const LINKS = [
  { href: "/admin/ops", label: "Overview" },
  { href: "/admin/ops/users", label: "Users" },
  { href: "/admin/ops/kyc", label: "KYC reviews" },
  { href: "/admin/ops/transactions", label: "Transactions" },
  { href: "/admin/ops/withdrawals", label: "Withdrawals" },
  { href: "/admin/ops/cards", label: "Cards" },
  { href: "/admin/ops/bills", label: "Bills" },
  { href: "/admin/ops/treasury", label: "Treasury" },
  { href: "/admin/ops/rates", label: "Rates" },
  { href: "/admin/ops/tickets", label: "Tickets" },
  { href: "/admin/ops/promotions", label: "Promotions" },
  { href: "/admin/ops/reports", label: "Reports" },
  { href: "/admin/ops/fraud", label: "Gift card queue" },
  { href: "/admin/ops/compliance", label: "Compliance" },
  { href: "/admin/ops/staff", label: "Staff" },
  { href: "/admin/ops/settings", label: "Settings" },
  { href: "/admin/ops/audit", label: "Audit log" },
  { href: "/admin/ops/flags", label: "Feature flags" },
  { href: "/ops", label: "Live console" },
  { href: "/admin/content", label: "CMS" },
];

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
      <aside className="side">
        <Link href="/" className="logo" style={{ color: "#fff", padding: "6px 10px 18px" }}>
          bitajo
        </Link>
        <p className="grp" style={{ fontSize: 12, color: "#6c7390", padding: "8px 12px" }}>
          Operations
        </p>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={active === l.href ? "on" : undefined}>
            {l.label}
          </Link>
        ))}
      </aside>
      <div className="body">
        <div className="pagettl">
          <div>
            <h1>{title}</h1>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
