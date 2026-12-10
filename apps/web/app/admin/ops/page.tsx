import Link from "next/link";

export const metadata = { title: "Admin ops" };

const SECTIONS = [
  { href: "/ops", title: "Live ops console", body: "Flags, fraud queue, corridors, Travel Rule stub (existing API)." },
  { href: "/admin/content", title: "CMS pages", body: "Marketing content, drafts, schedule, revisions." },
  { href: "/admin/content/strings", title: "UI strings", body: "Auth/app/KYC copy via t()." },
  { href: "/admin/content/media", title: "Media library", body: "Seeded assets; upload/replace next." },
  { href: "/kyc", title: "KYC review (user path)", body: "Staff decide queue still behind CRY-27 permission." },
];

const ROADMAP = [
  "Users / user detail",
  "KYC queue + reviewer notes",
  "Transactions + withdrawals",
  "Gift card trades",
  "Cards / bills admin",
  "Rates + treasury",
  "Compliance / tickets / promotions",
  "Reports / staff / audit log",
];

export default function AdminOpsHub() {
  return (
    <div className="cms-admin">
      <aside className="side">
        <Link href="/" className="logo" style={{ color: "#fff", padding: "6px 10px 18px" }}>
          bitajo
        </Link>
        <p className="grp" style={{ fontSize: 12, color: "#6c7390", padding: "8px 12px" }}>
          Operations
        </p>
        <Link href="/admin/ops" className="on">
          Overview
        </Link>
        <Link href="/ops">Live console</Link>
        <Link href="/admin/content">CMS</Link>
        <Link href="/">View site</Link>
      </aside>
      <div className="body">
        <div className="pagettl">
          <div>
            <h1>Admin operations</h1>
            <p>Hub for staff tools from the BITAJO admin prototype.</p>
          </div>
        </div>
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
        <div className="card" style={{ marginTop: 8 }}>
          <h3>Prototype screens still to wire</h3>
          <div className="list" style={{ marginTop: 8 }}>
            {ROADMAP.map((item) => (
              <div key={item} className="li">
                <div className="grow">
                  <div className="t">{item}</div>
                  <div className="s">From design/bitajo-ui/admin.html</div>
                </div>
                <span className="pill">Queued</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
