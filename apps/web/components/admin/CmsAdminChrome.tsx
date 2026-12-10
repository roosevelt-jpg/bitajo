import Link from "next/link";
import type { ReactNode } from "react";
import { CmsRoleBadge } from "@/components/admin/CmsRoleBadge";

const LINKS = [
  { href: "/admin/content", label: "Pages" },
  { href: "/admin/content/globals", label: "Globals" },
  { href: "/admin/content/collections", label: "Collections" },
  { href: "/admin/content/strings", label: "UI strings" },
  { href: "/admin/content/media", label: "Media" },
  { href: "/admin/ops", label: "Ops hub" },
  { href: "/", label: "View site" },
];

export function CmsAdminChrome({
  active,
  children,
}: {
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
          Website content
        </p>
        <CmsRoleBadge />
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={active === l.href ? "on" : undefined}>
            {l.label}
          </Link>
        ))}
      </aside>
      <div className="body">{children}</div>
    </div>
  );
}
