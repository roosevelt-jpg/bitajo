import { notFound } from "next/navigation";
import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { listRevisions } from "@/lib/cms/file-store";
import { loadPageForEditLive } from "@/lib/cms/load";
import { EditorClient } from "./EditorClient";

export default async function AdminContentEditor({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await loadPageForEditLive(slug);
  if (!page) notFound();
  const revisions = listRevisions(slug).map((r) => ({
    id: r.id,
    note: r.note,
    createdAt: r.createdAt,
    createdById: r.createdById,
  }));

  return (
    <CmsAdminChrome active="/admin/content">
      <EditorClient
        page={page}
        liveHref={slug === "home" ? "/" : `/${slug}`}
        initialRevisions={revisions}
      />
    </CmsAdminChrome>
  );
}
