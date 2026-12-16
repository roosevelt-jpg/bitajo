import Link from "next/link";
import type { ReactNode } from "react";
import { CmsRoleBadge } from "@/components/admin/CmsRoleBadge";

const WEB_LINKS = [
  { href: "/admin/content", label: "Pages" },
  { href: "/admin/content/pricing", label: "Pricing & corridors" },
  { href: "/admin/content/ai", label: "Ask AI" },
  { href: "/admin/content/promos", label: "Promos" },
  { href: "/admin/content/security", label: "Security & emails" },
  { href: "/admin/content/globals", label: "Globals" },
  { href: "/admin/content/collections", label: "Collections" },
  { href: "/admin/content/strings", label: "UI strings" },
  { href: "/admin/content/media", label: "Media" },
];

const MOBILE_LINKS = [
  { href: "/admin/content/mobile", label: "Mobile app" },
];

const OTHER = [
  { href: "/admin/ops", label: "Ops hub" },
  { href: "/home", label: "App home" },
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
      <aside className="side" aria-label="CMS navigation">
        <Link href="/admin/content" className="logo">
          sawa
          <span>CMS</span>
        </Link>
        <CmsRoleBadge />
        <div className="side-group">
          <p className="grp">Website content</p>
          {WEB_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={active === l.href ? "on" : undefined}>
              {l.label}
            </Link>
          ))}
        </div>
        <div className="side-group">
          <p className="grp">Mobile app</p>
          {MOBILE_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={active === l.href ? "on" : undefined}>
              {l.label}
            </Link>
          ))}
        </div>
        <div className="side-group">
          <p className="grp">More</p>
          {OTHER.map((l) => (
            <Link key={l.href} href={l.href} className={active === l.href ? "on" : undefined}>
              {l.label}
            </Link>
          ))}
        </div>
      </aside>
      <div className="body">
        <div className="admin-panel">{children}</div>
      </div>
    </div>
  );
}
