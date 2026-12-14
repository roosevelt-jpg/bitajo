import type { MetadataRoute } from "next";
import { listLegal, listPublishedPages } from "@/lib/cms/load";
import { PRODUCTION_SITE_URL, resolvePublicSiteUrl } from "@/lib/site-url";

const SITE =
  resolvePublicSiteUrl(process.env.NEXT_PUBLIC_SITE_URL) || PRODUCTION_SITE_URL;

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = listPublishedPages().map((p) => {
    const path = p.slug === "home" ? "/" : `/${p.slug}`;
    return {
      url: `${SITE}${path}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: p.slug === "home" ? 1 : 0.7,
    };
  });

  const legal = listLegal().map((d) => ({
    url: `${SITE}/legal/${d.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.4,
  }));

  return [...pages, ...legal];
}
