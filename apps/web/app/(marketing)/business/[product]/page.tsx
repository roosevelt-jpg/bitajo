import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteCtaBand, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { EndpointDocCard } from "@/components/developers/ApiDocs";
import { BUSINESS_PRODUCTS, businessProduct } from "@/lib/business-api-docs";
import { loadGlobalsLive } from "@/lib/cms/load";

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
  const globals = await loadGlobalsLive();

  return (
    <>
      <SiteHeader globals={globals} />
      <main className="api-docs">
        <div
          className="band band-hero-photo tone-dark pagehead api-docs-product-hero"
          style={{
            backgroundImage: "url(/cms-media/seed/hero-business.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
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
            <h1 style={{ marginTop: 12, color: "#fff" }}>{doc.title}</h1>
            <p style={{ marginTop: 10, maxWidth: "62ch", color: "rgb(255 255 255 / .88)" }}>
              {doc.summary}
            </p>
            <p style={{ marginTop: 12, fontSize: 13, color: "rgb(255 255 255 / .9)" }}>
              Base URL <code>https://api.sawamoney.com</code>. Create keys in the{" "}
              <Link href="/portal" style={{ color: "#d6ff3c" }}>
                merchant dashboard
              </Link>
              . Full reference:{" "}
              <Link href={`/developers/${doc.slug}`} style={{ color: "#d6ff3c" }}>
                /developers/{doc.slug}
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="band" style={{ background: "var(--surface)" }}>
          <div className="wrap" style={{ maxWidth: 920 }}>
            <h2>Endpoints</h2>
            <p className="muted" style={{ marginTop: 8, maxWidth: "60ch", fontSize: 13 }}>
              Each route lists method, path, auth, purpose, and request and response examples.
            </p>
            <div className="api-endpoint-list" style={{ marginTop: 14 }}>
              {doc.endpoints.map((endpoint) => (
                <EndpointDocCard
                  key={`${endpoint.method} ${endpoint.path} ${endpoint.purpose}`}
                  endpoint={endpoint}
                />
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
