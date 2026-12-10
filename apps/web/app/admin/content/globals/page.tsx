import Link from "next/link";
import { loadGlobals } from "@/lib/cms/load";

export const metadata = { title: "CMS globals" };

export default function AdminGlobalsPage() {
  const globals = loadGlobals();
  return (
    <div className="cms-admin">
      <aside className="side">
        <Link href="/" className="logo" style={{ color: "#fff", padding: "6px 10px 18px" }}>
          bitajo
        </Link>
        <Link href="/admin/content">Pages</Link>
        <Link href="/admin/content/globals" className="on">
          Globals
        </Link>
        <Link href="/admin/content/strings">UI strings</Link>
        <Link href="/admin/content/media">Media</Link>
        <Link href="/">View site</Link>
      </aside>
      <div className="body">
        <h1>Navigation and globals</h1>
        <p className="muted">Header, footer, CTA band and contact — from `lib/cms/globals.ts` seed.</p>
        <div className="card">
          <h3>Header links</h3>
          <ul>
            {globals.header.links.map((l) => (
              <li key={l.href}>
                {l.label} → {l.href}
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Footer disclaimer</h3>
          <p className="muted">{globals.footer.disclaimer}</p>
        </div>
        <div className="card">
          <h3>Contact</h3>
          <p>
            {globals.contact.email} · {globals.contact.office}
          </p>
        </div>
      </div>
    </div>
  );
}
