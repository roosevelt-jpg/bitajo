import Link from "next/link";
import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { listAllCmsPagesLive } from "@/lib/cms/load";
import { CreatePageForm } from "./CreatePageForm";

export const metadata = { title: "CMS pages" };

export default async function AdminContentPages() {
  const pages = await listAllCmsPagesLive();
  return (
    <CmsAdminChrome active="/admin/content">
      <div className="pagettl">
        <div>
          <h1>Pages</h1>
          <p>
            Seed defaults live in code; admin edits overlay in <code>.data/cms</code> (and Prisma).
            Re-seed never overwrites overlays — use <code>pnpm seed:reset-content</code> to wipe
            them. Draft preview: <code>/preview/[slug]</code>.
          </p>
        </div>
      </div>
      <CreatePageForm />
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Slug</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {pages.map((p) => (
              <tr key={p.slug}>
                <td>{p.title}</td>
                <td>
                  <code>/{p.slug === "home" ? "" : p.slug}</code>
                </td>
                <td>
                  <span
                    className={`pill${p.status === "PUBLISHED" ? " up" : p.status === "SCHEDULED" ? " brand" : ""}`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="n">
                  <Link className="btn btn-sm btn-ghost" href={`/preview/${p.slug}`} target="_blank">
                    Preview
                  </Link>
                  <Link
                    className="btn btn-sm btn-ghost"
                    href={p.slug === "home" ? "/" : `/${p.slug}`}
                  >
                    Live
                  </Link>
                  <Link className="btn btn-sm btn-primary" href={`/admin/content/${p.slug}`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CmsAdminChrome>
  );
}
