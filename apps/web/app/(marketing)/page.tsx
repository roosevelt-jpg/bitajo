import type { Metadata } from "next";
import { MarketingPageView } from "@/components/cms/MarketingPage";
import { loadGlobals, loadPage } from "@/lib/cms/load";
import { preparePageForRender } from "@/lib/cms/prepare-page";
import { notFound } from "next/navigation";

export function generateMetadata(): Metadata {
  const page = loadPage("home");
  if (!page) return {};
  return {
    title: { absolute: page.seo.title },
    description: page.seo.description,
    robots: page.seo.noindex ? { index: false, follow: false } : undefined,
    alternates: { canonical: "/" },
  };
}

export default function HomePage() {
  const page = loadPage("home");
  if (!page) notFound();
  return <MarketingPageView page={preparePageForRender(page)} globals={loadGlobals()} />;
}
