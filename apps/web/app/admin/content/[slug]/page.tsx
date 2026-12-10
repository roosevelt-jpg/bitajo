import Link from "next/link";
import { notFound } from "next/navigation";
import { listRevisions } from "@/lib/cms/file-store";
import { loadPageForEdit } from "@/lib/cms/load";
import { EditorClient } from "./EditorClient";

export default async function AdminContentEditor({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = loadPageForEdit(slug);
  if (!page) notFound();
  const revisions = listRevisions(slug).map((r) => ({
    id: r.id,
    note: r.note,
    createdAt: r.createdAt,
    createdById: r.createdById,
  }));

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
        <Link href="/admin/ops">Ops hub</Link>
      </aside>
      <EditorClient
        page={page}
        liveHref={slug === "home" ? "/" : `/${slug}`}
        initialRevisions={revisions}
      />
    </div>
  );
}
