import Link from "next/link";
import { notFound } from "next/navigation";
import { loadPage } from "@/lib/cms/load";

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
      </aside>
      <div className="body">
        <div className="pagettl">
          <div>
            <h1>{page.title}</h1>
            <p>
              Sections are seeded defaults (`lib/cms/seed`). Full form editor + Prisma persist lands
              next; structure is editable via seed keys below.
            </p>
          </div>
          <Link className="btn btn-ghost" href={slug === "home" ? "/" : `/${slug}`}>
            Preview
          </Link>
        </div>
        <div className="stackv">
          {page.sections.map((s) => (
            <div className="card" key={s.key}>
              <div className="row between">
                <div>
                  <span className="pill brand">{s.type}</span>
                  <h3 style={{ marginTop: 8 }}>{s.key}</h3>
                  <p className="muted small">order {s.order}</p>
                </div>
                <span className="pill up">visible</span>
              </div>
              <pre
                style={{
                  marginTop: 12,
                  background: "var(--surface)",
                  padding: 14,
                  borderRadius: 12,
                  overflow: "auto",
                  fontSize: 13,
                  maxHeight: 220,
                }}
              >
                {JSON.stringify(s.data, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
