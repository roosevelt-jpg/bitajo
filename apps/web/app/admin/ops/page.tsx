import Link from "next/link";
import { AdminChrome } from "@/components/admin/AdminChrome";

export const metadata = { title: "Admin ops" };

const SECTIONS = [
  { href: "/admin/ops/users", title: "Users", body: "Search accounts, wallets, and recent KYC cases." },
  { href: "/admin/ops/kyc", title: "KYC reviews", body: "Staff approve/reject queue (ops-gated)." },
  { href: "/admin/ops/transactions", title: "Transactions", body: "Deposits, payouts, transfers, crypto, gifts, bills." },
  { href: "/admin/ops/withdrawals", title: "Withdrawals", body: "Approve or reject pending payouts and crypto outs." },
  { href: "/admin/ops/cards", title: "Cards", body: "Issued virtual cards with staff freeze/unfreeze." },
  { href: "/admin/ops/bills", title: "Bills", body: "Provider routing toggles and recent payments." },
  { href: "/admin/ops/treasury", title: "Treasury", body: "Hot/cold stub balances and proof-of-reserves." },
  { href: "/admin/ops/rates", title: "Rates", body: "Editable spreads, FX, gift-card rates, and fees." },
  { href: "/admin/ops/tickets", title: "Tickets", body: "Support inbox with macros and status updates." },
  { href: "/admin/ops/promotions", title: "Promotions", body: "Referral settings, codes, and broadcasts." },
  { href: "/admin/ops/reports", title: "Reports", body: "On-demand liability and growth snapshots." },
  { href: "/admin/ops/staff", title: "Staff", body: "Role assignments and permission matrix." },
  { href: "/admin/ops/settings", title: "Settings", body: "Platform switches, tier limits, admin security." },
  { href: "/admin/ops/fraud", title: "Gift card queue", body: "Manual review for sell-side gift cards." },
  { href: "/admin/ops/compliance", title: "Compliance", body: "Screening hits and clear actions." },
  { href: "/admin/ops/audit", title: "Audit log", body: "Staff actions from the ops API." },
  { href: "/admin/ops/flags", title: "Feature flags", body: "Toggle corridor and product flags." },
  { href: "/ops", title: "Live ops console", body: "Full interactive console in the app shell." },
  { href: "/admin/content", title: "CMS pages", body: "Marketing drafts, publish, revisions." },
  { href: "/admin/content/globals", title: "CMS globals", body: "Header, announcement, footer, store links." },
  { href: "/admin/content/collections", title: "CMS collections", body: "FAQs, help topics, and legal documents." },
];

export default function AdminOpsHub() {
  return (
    <AdminChrome
      title="Admin operations"
      subtitle="Staff tools from the BITAJO admin prototype — wired to live ops APIs where available."
      active="/admin/ops"
    >
      <div className="grid3">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="card soft"
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <h3>{s.title}</h3>
            <p className="muted small" style={{ marginTop: 6 }}>
              {s.body}
            </p>
          </Link>
        ))}
      </div>
    </AdminChrome>
  );
}
