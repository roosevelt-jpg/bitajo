import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteCtaBand, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { BUSINESS_PRODUCTS, businessProduct } from "@/lib/business-api-docs";
import { loadGlobals } from "@/lib/cms/load";

export function generateStaticParams() {
  return BUSINESS_PRODUCTS.map((product) => ({ product: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ product: string }>;
}): Promise<Metadata> {
  const { product } = await params;
  const doc = businessProduct(product);
  if (!doc) return {};
  return {
    title: { absolute: `${doc.title} — Sawa` },
    description: doc.summary,
    alternates: { canonical: `/business/${doc.slug}` },
  };
}

export default async function BusinessProductPage({
  params,
}: {
  params: Promise<{ product: string }>;
}) {
  const { product } = await params;
  const doc = businessProduct(product);
  if (!doc) notFound();
  const globals = loadGlobals();

  return (
    <>
      <SiteHeader globals={globals} />
      <main>
        <div
          className="band band-hero-photo tone-dark pagehead"
          style={{
            backgroundImage: "url(/cms-media/seed/hero-business.jpg)",
            color: "#fff",
          }}
        >
          <div className="wrap" style={{ maxWidth: 860 }}>
            <Link
              className="backlink"
              href="/business#products"
              style={{ color: "rgb(255 255 255 / .85)" }}
            >
              All products
            </Link>
            <h1 style={{ marginTop: 16, color: "#fff" }}>{doc.title}</h1>
            <p style={{ marginTop: 12, maxWidth: "62ch", color: "rgb(255 255 255 / .88)" }}>
              {doc.summary}
            </p>
            <p style={{ marginTop: 16 }}>
              Base URL <code>https://api.sawamoney.com</code>. Create keys in the{" "}
              <Link href="/portal">merchant dashboard</Link>. The secret is shown once there.
              Live keys stay in that dashboard. Examples on this page use a sandbox placeholder
              such as <code>bj_test_…</code>.
            </p>
          </div>
        </div>
        <div className="band">
          <div className="wrap" style={{ maxWidth: 860 }}>
            <h2>Endpoints</h2>
            <div style={{ display: "grid", gap: 14, marginTop: 20 }}>
              {doc.endpoints.map((endpoint) => (
                <article key={`${endpoint.method} ${endpoint.path}`} className="card">
                  <p style={{ fontWeight: 700 }}>
                    {endpoint.method} <code>{endpoint.path}</code>
                  </p>
                  <p className="muted" style={{ marginTop: 8 }}>
                    {endpoint.auth}
                  </p>
                  <p style={{ marginTop: 8 }}>{endpoint.purpose}</p>
                </article>
              ))}
            </div>
            <pre
              className="card"
              style={{ marginTop: 16, padding: 14, overflowX: "auto", fontSize: 13 }}
            >{`curl https://api.sawamoney.com${doc.endpoints[0]?.path} \\
  -H "Authorization: Bearer bj_test_…"`}</pre>
          </div>
        </div>
      </main>
      <SiteCtaBand globals={globals} />
      <SiteFooter globals={globals} />
    </>
  );
}
