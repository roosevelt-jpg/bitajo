import Link from "next/link";
import { notFound } from "next/navigation";
import { loadPage } from "@/lib/cms/load";
import { EditorClient } from "./EditorClient";

export default async function AdminContentEditor({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = loadPage(slug);
  if (!page) notFound();

  return (
    <div className="cms-admin">
      <aside className="side">
        <Link href="/admin/content" style={{ color: "#fff", padding: "6px 10px 18px" }}>
          ← Pages
        </Link>
        <Link href="/admin/content" className="on">
          Editor
        </Link>
        <Link href="/admin/content/strings">UI strings</Link>
        <Link href="/admin/content/media">Media</Link>
      </aside>
      <EditorClient page={page} liveHref={slug === "home" ? "/" : `/${slug}`} />
    </div>
  );
}
