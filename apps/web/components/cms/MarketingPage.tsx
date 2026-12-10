import { SectionRenderer } from "@/components/cms/SectionRenderer";
import { SiteCtaBand, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { CmsGlobals, CmsPage } from "@/lib/cms/types";

export function MarketingPageView({
  page,
  globals,
}: {
  page: CmsPage;
  globals: CmsGlobals;
}) {
  return (
    <>
      <SiteHeader globals={globals} />
      <main>
        {page.sections.map((section) => (
          <SectionRenderer key={section.key} section={section} />
        ))}
      </main>
      <SiteCtaBand globals={globals} />
      <SiteFooter globals={globals} />
    </>
  );
}
