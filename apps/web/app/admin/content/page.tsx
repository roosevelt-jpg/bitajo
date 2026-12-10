import Link from "next/link";
import { CmsAdminChrome } from "@/components/admin/CmsAdminChrome";
import { listAllCmsPages } from "@/lib/cms/load";

export const metadata = { title: "CMS pages" };

export default function AdminContentPages() {
  const pages = listAllCmsPages();
  return (
    <CmsAdminChrome active="/admin/content">
      <div className="pagettl">
        <div>
          <h1>Pages</h1>
          <p>
            Seed + file overlay (`.data/cms`). Publish/draft/schedule persist and revalidate live
            routes. Prisma hydrate when DATABASE_URL is set.
          </p>
        </div>
      </div>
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
                  <Link
                    className="btn btn-sm btn-ghost"
                    href={p.slug === "home" ? "/" : `/${p.slug}`}
                  >
                    View live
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
