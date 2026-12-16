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

function JsonBlock({ label, value }: { label: string; value: unknown }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div className="small muted" style={{ fontWeight: 700, marginBottom: 6 }}>
        {label}
      </div>
      <pre
        className="card"
        style={{
          margin: 0,
          padding: 14,
          overflowX: "auto",
          fontSize: 12.5,
          lineHeight: 1.45,
          background: "#0b0d17",
          color: "#e8ecf8",
          borderColor: "#1f2438",
        }}
      >
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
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
  const catalog = {
    product: doc.slug,
    title: doc.title,
    baseUrl: "https://api.sawamoney.com",
    endpoints: doc.endpoints.map((endpoint) => ({
      method: endpoint.method,
      path: endpoint.path,
      auth: endpoint.auth,
      purpose: endpoint.purpose,
      request: endpoint.request,
      response: endpoint.response,
    })),
  };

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
          <div className="wrap" style={{ maxWidth: 920 }}>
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
              <Link href="/portal">merchant dashboard</Link>. Full catalog JSON:{" "}
              <Link href="/api/developers/endpoints">/api/developers/endpoints</Link>.
            </p>
          </div>
        </div>

        <div className="band" style={{ background: "var(--surface)" }}>
          <div className="wrap" style={{ maxWidth: 920 }}>
            <h2>Endpoints (JSON)</h2>
            <p className="muted" style={{ marginTop: 8, maxWidth: "60ch" }}>
              Every route below includes request and response JSON fields you can copy into your
              integration.
            </p>
            <JsonBlock label="Product catalog" value={catalog} />
          </div>
        </div>

        <div className="band">
          <div className="wrap" style={{ maxWidth: 920 }}>
            <h2>Per-endpoint fields</h2>
            <div style={{ display: "grid", gap: 18, marginTop: 20 }}>
              {doc.endpoints.map((endpoint) => (
                <article
                  key={`${endpoint.method} ${endpoint.path}`}
                  className="card"
                  style={{ padding: 18 }}
                >
                  <p style={{ fontWeight: 800, margin: 0, letterSpacing: "-0.02em" }}>
                    <span
                      style={{
                        display: "inline-block",
                        minWidth: 52,
                        marginRight: 8,
                        color: "var(--brand)",
                      }}
                    >
                      {endpoint.method}
                    </span>
                    <code>{endpoint.path}</code>
                  </p>
                  <p className="muted" style={{ marginTop: 8 }}>
                    {endpoint.auth}
                  </p>
                  <p style={{ marginTop: 8 }}>{endpoint.purpose}</p>
                  <JsonBlock
                    label="Request JSON"
                    value={
                      endpoint.request === null
                        ? { note: "No body — path/query only" }
                        : endpoint.request
                    }
                  />
                  <JsonBlock label="Response JSON" value={endpoint.response} />
                  <JsonBlock
                    label="curl"
                    value={{
                      method: endpoint.method,
                      url: `https://api.sawamoney.com${endpoint.path}`,
                      headers: {
                        Authorization: "Bearer bj_test_…",
                        "Content-Type": "application/json",
                      },
                      body: endpoint.request,
                    }}
                  />
                </article>
              ))}
            </div>
          </div>
        </div>
      </main>
      <SiteCtaBand globals={globals} />
      <SiteFooter globals={globals} />
    </>
  );
}
