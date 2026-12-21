import Link from "next/link";
import { AdminChrome } from "@/components/admin/AdminChrome";

export const metadata = { title: "Admin ops" };

const SECTIONS: Array<{
  label: string;
  items: Array<{ href: string; title: string; body: string }>;
}> = [
  {
    label: "Customers",
    items: [
      { href: "/admin/ops/users", title: "Users", body: "Search accounts, wallets, and KYC cases." },
      { href: "/admin/ops/kyc", title: "KYC reviews", body: "Approve or reject identity cases." },
      { href: "/admin/ops/tickets", title: "Tickets", body: "Support inbox with macros." },
    ],
  },
  {
    label: "Money movement",
    items: [
      { href: "/admin/ops/transactions", title: "Transactions", body: "Deposits, payouts, transfers, crypto." },
      { href: "/admin/ops/withdrawals", title: "Withdrawals", body: "Approve pending payouts and crypto outs." },
      { href: "/admin/ops/cards", title: "Cards", body: "Issued virtual cards — freeze or unfreeze." },
      { href: "/admin/ops/bills", title: "Bills", body: "Provider routing and recent payments." },
      { href: "/admin/ops/treasury", title: "Treasury", body: "Hot/cold balances and reserves." },
      { href: "/admin/ops/rates", title: "Rates", body: "Profit caps, FX spreads, gift cards, and fees." },
    ],
  },
  {
    label: "Risk & growth",
    items: [
      { href: "/admin/ops/fraud", title: "Gift card queue", body: "Manual review for sell-side gifts." },
      { href: "/admin/ops/compliance", title: "Compliance", body: "Screening hits and clear actions." },
      { href: "/admin/ops/promotions", title: "Promotions", body: "Referrals, codes, broadcasts." },
      { href: "/admin/ops/reports", title: "Reports", body: "Liability and growth snapshots." },
      { href: "/admin/ops/audit", title: "Audit log", body: "Staff actions from the ops API." },
    ],
  },
  {
    label: "Platform",
    items: [
      { href: "/ops", title: "Live console", body: "Flags, fraud queue, staff roles — same ink sidebar." },
      { href: "/admin/ops/staff", title: "Staff", body: "Role assignments and permissions." },
      { href: "/admin/ops/settings", title: "Settings", body: "Platform switches and tier limits." },
      { href: "/admin/ops/flags", title: "Feature flags", body: "Corridor and product toggles." },
      { href: "/admin/content", title: "CMS", body: "Marketing pages, globals, collections." },
    ],
  },
];

export default function AdminOpsHub() {
  return (
    <AdminChrome
      title="Operations"
      subtitle="Staff tools for customers, money rails, risk, and platform controls."
      active="/admin/ops"
    >
      {SECTIONS.map((section) => (
        <div key={section.label} className="stackv" style={{ gap: 10 }}>
          <p className="admin-section-label">{section.label}</p>
          <div className="grid3">
            {section.items.map((s) => (
              <Link key={s.href} href={s.href} className="admin-card">
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </AdminChrome>
  );
}
