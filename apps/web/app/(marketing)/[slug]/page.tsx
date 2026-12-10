import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingPageView } from "@/components/cms/MarketingPage";
import { listPublishedPages, loadGlobals, loadPage } from "@/lib/cms/load";
import { preparePageForRender } from "@/lib/cms/prepare-page";

const RESERVED = new Set(["api", "admin", "app", "onboarding", "auth", "preview"]);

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
      robots: page.seo.noindex ? { index: false, follow: false } : undefined,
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
  return <MarketingPageView page={preparePageForRender(page)} globals={loadGlobals()} />;
}
