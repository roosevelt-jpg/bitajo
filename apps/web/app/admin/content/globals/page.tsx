import Link from "next/link";
import { loadGlobals } from "@/lib/cms/load";
import { GlobalsEditor } from "./GlobalsEditor";

export const metadata = { title: "CMS globals" };

export default function AdminGlobalsPage() {
  const globals = loadGlobals();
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
        <Link href="/admin/content/globals" className="on">
          Globals
        </Link>
        <Link href="/admin/content/strings">UI strings</Link>
        <Link href="/admin/content/media">Media</Link>
        <Link href="/">View site</Link>
      </aside>
      <div className="body">
        <GlobalsEditor initial={globals} />
      </div>
    </div>
  );
}
