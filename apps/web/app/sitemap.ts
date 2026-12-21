import type { MetadataRoute } from "next";
import { BUSINESS_PRODUCTS } from "@/lib/business-api-docs";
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

  const docs = [
    {
      url: `${SITE}/developers`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
    ...BUSINESS_PRODUCTS.flatMap((product) => [
      {
        url: `${SITE}/developers/${product.slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.6,
      },
      {
        url: `${SITE}/business/${product.slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.6,
      },
    ]),
  ];

  return [...pages, ...docs, ...legal];
}
