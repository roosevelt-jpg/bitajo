import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteCtaBand, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { listLegal, loadGlobals, loadLegal } from "@/lib/cms/load";

export function generateStaticParams() {
  return listLegal().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = loadLegal(slug);
  if (!doc) return {};
  return {
    title: doc.title,
    description: `${doc.title} — BITAJO (placeholder for counsel)`,
  };
}

export default async function LegalDocPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = loadLegal(slug);
  if (!doc) notFound();
  const globals = loadGlobals();
  const all = listLegal();

  return (
    <>
      <SiteHeader globals={globals} />
      <div className="pagehead band">
        <div className="wrap">
          <h1>Legal</h1>
          <p>Placeholder outlines. Replace with text from your counsel before launch.</p>
        </div>
      </div>
      <div className="band">
        <div className="wrap">
          <div className="tabs" style={{ marginBottom: 24 }}>
            {all.map((d) => (
              <Link
                key={d.slug}
                href={`/legal/${d.slug}`}
                className={d.slug === slug ? "on" : undefined}
                style={{
                  padding: "12px 14px",
                  fontWeight: 600,
                  color: d.slug === slug ? "var(--ink)" : "var(--muted)",
                  borderBottom: d.slug === slug ? "2px solid var(--brand)" : "2px solid transparent",
                }}
              >
                {d.title}
              </Link>
            ))}
          </div>
          <article className="legal">
            <h2 style={{ marginBottom: 12 }}>{doc.title}</h2>
            {"version" in doc && doc.version ? (
              <p className="small muted" style={{ marginBottom: 16 }}>
                Version {doc.version}
                {"effectiveAt" in doc && doc.effectiveAt ? ` · effective ${doc.effectiveAt}` : ""}
              </p>
            ) : null}
            {doc.sections.map((s) => (
              <div key={s.heading}>
                <h3>{s.heading}</h3>
                <p>{s.body}</p>
              </div>
            ))}
          </article>
        </div>
      </div>
      <SiteCtaBand globals={globals} />
      <SiteFooter globals={globals} />
    </>
  );
}
