import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingPageView } from "@/components/cms/MarketingPage";
import { listPublishedPages, loadGlobalsLive, loadPageLive } from "@/lib/cms/load";
import { preparePageForRender } from "@/lib/cms/prepare-page";

export const dynamic = "force-dynamic";

const RESERVED = new Set(["api", "admin", "app", "onboarding", "auth", "preview", "developers"]);

export function generateStaticParams() {
  return listPublishedPages()
    .filter((p) => p.slug !== "home")
    .map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  return params.then(async ({ slug }) => {
    const page = await loadPageLive(slug);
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
  const page = await loadPageLive(slug);
  if (!page) notFound();
  return <MarketingPageView page={preparePageForRender(page)} globals={await loadGlobalsLive()} />;
}
