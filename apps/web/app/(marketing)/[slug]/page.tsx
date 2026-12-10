import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingPageView } from "@/components/cms/MarketingPage";
import { listPublishedPages, loadGlobals, loadPage } from "@/lib/cms/load";

const RESERVED = new Set(["api", "admin", "app", "onboarding", "auth"]);

export function generateStaticParams() {
  return listPublishedPages()
    .filter((p) => p.slug !== "home")
    .map((p) => ({ slug: p.slug }));
}

export function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  return params.then(({ slug }) => {
    const page = loadPage(slug);
    if (!page) return {};
    return {
      title: { absolute: page.seo.title },
      description: page.seo.description,
      alternates: { canonical: `/${slug}` },
    };
  });
}

export default async function MarketingSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (RESERVED.has(slug)) notFound();
  const page = loadPage(slug);
  if (!page) notFound();
  return <MarketingPageView page={page} globals={loadGlobals()} />;
}
