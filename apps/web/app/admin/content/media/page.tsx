import Link from "next/link";
import { MediaLibraryClient } from "./MediaLibraryClient";

export const metadata = { title: "Media library" };

export default function AdminMediaPage() {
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
        <Link href="/admin/content/strings">UI strings</Link>
        <Link href="/admin/content/media" className="on">
          Media
        </Link>
        <Link href="/">View site</Link>
      </aside>
      <div className="body">
        <div className="pagettl">
          <div>
            <h1>Media library</h1>
            <p>Seeded assets with replace, reset-to-default, and version history.</p>
          </div>
        </div>
        <MediaLibraryClient />
      </div>
    </div>
  );
}
