import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteCtaBand, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ApiDocsNav, EndpointDocCard } from "@/components/developers/ApiDocs";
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
    title: { absolute: `${doc.title} docs — Sawa` },
    description: doc.summary,
    alternates: { canonical: `/developers/${doc.slug}` },
  };
}

export default async function DeveloperProductPage({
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
        <div className="band api-docs-hero">
          <div className="wrap">
            <Link className="backlink" href="/developers">
              All APIs
            </Link>
            <h1 style={{ marginTop: 10 }}>{doc.title}</h1>
            <p className="muted api-docs-lead">{doc.summary}</p>
            <p className="api-docs-base">
              Base URL <code>https://api.sawamoney.com</code>
              {" · "}
              <Link href={`/business/${doc.slug}`}>Product page</Link>
              {" · "}
              <Link href="/portal">Merchant dashboard</Link>
            </p>
            <ApiDocsNav products={BUSINESS_PRODUCTS} active={doc.slug} />
          </div>
        </div>
        <div className="band" style={{ paddingTop: 8 }}>
          <div className="wrap api-endpoint-list">
            {doc.endpoints.map((endpoint) => (
              <EndpointDocCard
                key={`${endpoint.method} ${endpoint.path} ${endpoint.purpose}`}
                endpoint={endpoint}
              />
            ))}
          </div>
        </div>
      </main>
      <SiteCtaBand globals={globals} />
      <SiteFooter globals={globals} />
    </>
  );
}
