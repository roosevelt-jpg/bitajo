import type { Metadata } from "next";
import Link from "next/link";
import { SiteCtaBand, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ApiDocsNav, ProductDocsSection } from "@/components/developers/ApiDocs";
import { BUSINESS_PRODUCTS } from "@/lib/business-api-docs";
import { loadGlobalsLive } from "@/lib/cms/load";

export const metadata: Metadata = {
  title: { absolute: "API docs — Sawa" },
  description:
    "Sawa business APIs grouped by product, with method, path, auth, and request and response examples.",
  alternates: { canonical: "/developers" },
};

export default async function DevelopersIndexPage() {
  const globals = await loadGlobalsLive();

  return (
    <>
      <SiteHeader globals={globals} />
      <main className="api-docs">
        <div className="band api-docs-hero">
          <div className="wrap">
            <p className="api-docs-kicker">Developers</p>
            <h1>Sawa API reference</h1>
            <p className="muted api-docs-lead">
              REST endpoints for payouts, wallets, cards, ramp, bills, checkout, and plugins.
              Sandbox keys stay in the merchant dashboard. This page lists the calls only.
            </p>
            <p className="api-docs-base">
              Base URL <code>https://api.sawamoney.com</code>
              {" · "}
              <Link href="/portal">Merchant dashboard</Link>
              {" · "}
              <Link href="/api/developers/endpoints?format=json">JSON catalog</Link>
            </p>
            <ApiDocsNav products={BUSINESS_PRODUCTS} />
          </div>
        </div>
        <div className="band">
          <div className="wrap api-docs-stack">
            {BUSINESS_PRODUCTS.map((product) => (
              <ProductDocsSection key={product.slug} product={product} />
            ))}
          </div>
        </div>
      </main>
      <SiteCtaBand globals={globals} />
      <SiteFooter globals={globals} />
    </>
  );
}
