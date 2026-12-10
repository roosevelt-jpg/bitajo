import Link from "next/link";
import { StringsEditor } from "./StringsEditor";

export const metadata = { title: "UI strings" };

export default function AdminUiStringsPage() {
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
        <StringsEditor />
      </div>
    </div>
  );
}
