import Link from "next/link";
import { listUiStrings } from "@/lib/cms/ui-strings";

export const metadata = { title: "UI strings" };

export default function AdminUiStringsPage() {
  const rows = listUiStrings();
  return (
    <div className="cms-admin">
      <aside className="side">
        <Link href="/" className="logo" style={{ color: "#fff", padding: "6px 10px 18px" }}>
          bitajo
        </Link>
        <p className="grp" style={{ fontSize: 12, color: "#6c7390", padding: "8px 12px" }}>
          Website content
        </p>
        <Link href="/admin/content">Pages</Link>
        <Link href="/admin/content/globals">Globals</Link>
        <Link href="/admin/content/strings" className="on">
          UI strings
        </Link>
        <Link href="/admin/content/media">Media</Link>
        <Link href="/">View site</Link>
      </aside>
      <div className="body">
        <div className="pagettl">
          <div>
            <h1>UI strings</h1>
            <p>
              Auth, KYC and app copy served by <code>t()</code>. Seed values shown; Prisma{" "}
              <code>UiString</code> is ready for DB-backed edits.
            </p>
          </div>
        </div>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Key</th>
                <th>Value</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td>
                    <code>{r.key}</code>
                  </td>
                  <td>{r.value}</td>
                  <td className="muted">{r.description ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
