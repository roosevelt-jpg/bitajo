import type { MetadataRoute } from "next";
import { PRODUCTION_SITE_URL, resolvePublicSiteUrl } from "@/lib/site-url";

const SITE =
  resolvePublicSiteUrl(process.env.NEXT_PUBLIC_SITE_URL) || PRODUCTION_SITE_URL;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/home", "/ops", "/portal"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
